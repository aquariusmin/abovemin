import { Readable } from 'stream';
import { createGunzip } from 'zlib';
import { log } from '@/lib/logger';
import { canView } from '@/lib/veto/access';
import { VIEW_HEADERS } from '@/lib/veto/payload';
import { loadDocument } from '@/lib/veto/store';

// 올라온 문서. /lab/veto의 iframe 안에서 돈다. 틀과 별개로 권한을 직접 확인한다.

// 안내 화면에서 멈추지 않도록 1분 뒤 틀에 다시 불러오기를 부탁한다.
const RETRY = "<script>setTimeout(() => parent.postMessage('veto:reload', '*'), 60000)</script>";

function message(text: string, status: number): Response {
  const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>VETO</title><p>${text}</p>${status === 404 ? '' : RETRY}</html>`;
  return new Response(html, { status, headers: VIEW_HEADERS });
}

export async function GET(request: Request) {
  if (!(await canView(request))) return message('Not Found', 404);
  let doc;
  try {
    doc = await loadDocument();
  } catch (error) {
    log.error('veto.read', error);
    return message('자료를 읽지 못했습니다', 503);
  }
  if (!doc) return message('아직 올라온 자료가 없습니다', 200);
  // Next는 핸들러의 Content-Encoding을 지우므로 gzip을 그대로 보낼 수 없다. 풀어서 스트림으로 보낸다
  // (Vercel의 4.5MB 응답 제한은 스트림에 걸리지 않고, 전송 압축은 플랫폼이 한다).
  const html = Readable.from([Buffer.from(doc.html_gz, 'base64')]).pipe(createGunzip());
  return new Response(Readable.toWeb(html) as ReadableStream<Uint8Array>, { headers: VIEW_HEADERS });
}
