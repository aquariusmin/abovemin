import { createHash } from 'crypto';
import { promisify } from 'util';
import { gunzip } from 'zlib';
import { z } from 'zod';

// PC가 만든 HTML 한 장을 gzip+base64로 받는다. 화면 코드는 이 저장소에 없다.
export const SCHEMA = 'veto-web/1';
// Vercel은 4.5MB가 넘는 요청 본문을 핸들러 전에 거절한다.
export const MAX_BODY_BYTES = 4_000_000;
export const MAX_HTML_BYTES = 30 * 1024 * 1024;
// 미래 시각이 한 번 저장되면 그 뒤의 정상 업로드가 모두 409가 된다. PC 시계 오차만 허용한다.
const MAX_CLOCK_SKEW_MS = 10 * 60 * 1000;

export const documentSchema = z.object({
  schema: z.literal(SCHEMA),
  updated_at: z.iso.datetime({ offset: true }),
  sha256: z.string().regex(/^[0-9a-f]{64}$/i),
  html_gz: z.base64().min(1),
});

export type VetoDocument = z.output<typeof documentSchema>;

export type Checked = { ok: true; doc: VetoDocument } | { ok: false; status: 400 | 413; error: string };

const gunzipAsync = promisify(gunzip);

export async function checkUpload(body: unknown, now: number, maxHtmlBytes = MAX_HTML_BYTES): Promise<Checked> {
  const parsed = documentSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, status: 400, error: `${issue?.path.join('.') || 'body'}: ${issue?.message ?? 'invalid'}` };
  }
  const doc = parsed.data;
  if (Date.parse(doc.updated_at) > now + MAX_CLOCK_SKEW_MS) {
    return { ok: false, status: 400, error: 'updated_at: 미래 시각' };
  }
  let html: Buffer;
  try {
    html = await gunzipAsync(Buffer.from(doc.html_gz, 'base64'), { maxOutputLength: maxHtmlBytes });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ERR_BUFFER_TOO_LARGE') {
      return { ok: false, status: 413, error: 'html_gz: 압축을 푼 크기 초과' };
    }
    return { ok: false, status: 400, error: 'html_gz: gzip이 아님' };
  }
  if (createHash('sha256').update(html).digest('hex') !== doc.sha256.toLowerCase()) {
    return { ok: false, status: 400, error: 'sha256: 불일치' };
  }
  return { ok: true, doc };
}

export function isOlder(incoming: string, stored: string): boolean {
  return Date.parse(incoming) < Date.parse(stored);
}

// content-length가 없거나 틀려도 상한에서 끊는다. 넘으면 null.
export async function readLimited(request: Request, limit = MAX_BODY_BYTES): Promise<string | null> {
  if (Number(request.headers.get('content-length') ?? 0) > limit) return null;
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

// next.config.ts의 전역 헤더는 /lab/veto와 /lab/veto/view를 건너뛴다. 필요한 헤더는 여기에 전부 있어야 한다.
export const BASE_HEADERS: Record<string, string> = {
  'Content-Type': 'text/html; charset=utf-8',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
};

// sandbox에 allow-same-origin을 넣지 않는다: 업로드 토큰이 새도 올라온 스크립트가 관리자 쿠키·API에 닿지 못한다.
export const VIEW_HEADERS: Record<string, string> = {
  ...BASE_HEADERS,
  'Content-Security-Policy': [
    'sandbox allow-scripts',
    "default-src 'none'",
    "script-src 'unsafe-inline'",
    "style-src 'unsafe-inline'",
    'img-src data:',
    'font-src data:',
    "frame-ancestors 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; '),
  'X-Frame-Options': 'SAMEORIGIN',
};
