import { NextResponse } from 'next/server';
import { log } from '@/lib/logger';
import { tokenMatches } from '@/lib/markets/ingest';
import { checkUpload, isOlder, readLimited } from '@/lib/veto/payload';
import { loadDocument, saveDocument } from '@/lib/veto/store';

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

// 관리자 API가 아니다: PC의 예약 작업이 부르므로 쿠키·Origin이 없고 VETO_PUBLISH_TOKEN만 본다.
export async function POST(request: Request) {
  if (!tokenMatches(request.headers.get('authorization'), process.env.VETO_PUBLISH_TOKEN)) {
    return fail(401, 'Unauthorized');
  }
  const text = await readLimited(request);
  if (text === null) return fail(413, 'Payload too large');
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return fail(400, 'Invalid JSON');
  }
  const checked = await checkUpload(body, Date.now());
  if (!checked.ok) return fail(checked.status, checked.error);
  const { doc } = checked;

  try {
    const stored = await loadDocument();
    if (stored && isOlder(doc.updated_at, stored.updated_at)) {
      return fail(409, `저장된 자료가 더 새것 (${stored.updated_at})`);
    }
    await saveDocument(doc);
  } catch (error) {
    log.error('veto.ingest', error);
    return fail(503, 'Storage unavailable');
  }
  return NextResponse.json({ ok: true, updated_at: doc.updated_at });
}
