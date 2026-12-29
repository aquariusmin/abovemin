import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { documentSchema, type VetoDocument } from './payload';

// /lab/markets와 같은 비공개 버킷(20261016120000_mi_dashboard_bucket.sql), 다른 접두사.
const BUCKET = 'mi-dashboard';
const FOLDER = 'veto/v1';
const NAME = 'dashboard.json';
const PATH = `${FOLDER}/${NAME}`;

// 아직 없으면 null. 읽기 실패는 던진다 — "자료 없음"으로 보이거나 409 검사를 건너뛰면 안 된다.
export async function loadDocument(): Promise<VetoDocument | null> {
  const files = getSupabaseAdmin().storage.from(BUCKET);
  // 같은 경로를 5분마다 덮어쓴다. nonce가 없으면 Storage CDN이 이전 본을 줄 수 있다.
  const { data, error } = await files.download(PATH, { cacheNonce: crypto.randomUUID() }, { cache: 'no-store' });
  if (error || !data) {
    const { data: listed, error: listError } = await files.list(FOLDER, { search: NAME });
    if (!listError && !listed.some(file => file.name === NAME)) return null;
    throw new Error(`veto read failed: ${(listError ?? error)?.message ?? 'empty'}`);
  }
  return documentSchema.parse(JSON.parse(await data.text()));
}

export async function saveDocument(doc: VetoDocument): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .storage.from(BUCKET)
    .upload(PATH, JSON.stringify(doc), { upsert: true, contentType: 'application/json', cacheControl: '0' });
  if (error) throw new Error(`veto write failed: ${error.message}`);
}
