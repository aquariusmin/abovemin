import { createHash } from 'crypto';
import { gzipSync } from 'zlib';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const token = 't'.repeat(40);
const mocks = vi.hoisted(() => ({ admin: false, stored: null as unknown, fail: false, save: vi.fn() }));

vi.mock('@/lib/auth', () => ({ isAdminRequest: async () => mocks.admin, passwordMatches: (a: string, b: string) => a === b }));
vi.mock('@/lib/veto/store', () => ({
  loadDocument: async () => {
    if (mocks.fail) throw new Error('down');
    return mocks.stored;
  },
  saveDocument: async (doc: unknown) => {
    mocks.save(doc);
    mocks.stored = doc;
  },
}));

import { POST } from '@/app/api/lab/veto/ingest/route';
import { GET as SHELL } from '@/app/lab/veto/route';
import { GET } from '@/app/lab/veto/view/route';
import { checkUpload, readLimited } from '@/lib/veto/payload';

const HTML = '<!doctype html><title>검증</title><script>1</script>';
const doc = (over: Record<string, unknown> = {}, html = HTML) => ({
  schema: 'veto-web/1',
  updated_at: '2026-12-29T15:00:00+09:00',
  sha256: createHash('sha256').update(html).digest('hex'),
  html_gz: gzipSync(html).toString('base64'),
  ...over,
});
const post = (body: unknown, auth: string | null = `Bearer ${token}`) =>
  POST(new Request('http://x/api/lab/veto/ingest', {
    method: 'POST',
    headers: auth ? { authorization: auth } : {},
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }));

const shareKey = 'k'.repeat(43);
const req = (query = '') => new Request(`http://x/lab/veto${query}`);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2026-12-29T07:00:00Z') });
  vi.stubEnv('VETO_PUBLISH_TOKEN', token);
  Object.assign(mocks, { admin: false, stored: null, fail: false });
  mocks.save.mockClear();
});

describe('VETO 업로드', () => {
  it('토큰이 없거나 틀리거나 설정이 없거나 짧으면 401', async () => {
    expect((await post(doc(), null)).status).toBe(401);
    expect((await post(doc(), 'Bearer nope')).status).toBe(401);
    vi.stubEnv('VETO_PUBLISH_TOKEN', undefined);
    expect((await post(doc())).status).toBe(401);
    vi.stubEnv('VETO_PUBLISH_TOKEN', 'short');
    expect((await post(doc(), 'Bearer short')).status).toBe(401);
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it('형식·시각·sha256·gzip이 틀리면 400', async () => {
    const bad = [
      '{', doc({ schema: 'veto-web/2' }), doc({ updated_at: '어제' }), doc({ updated_at: '2026-12-29T15:00:00' }),
      doc({ updated_at: '2027-12-29T15:00:00+09:00' }), doc({ sha256: 'a'.repeat(64) }),
      doc({ html_gz: Buffer.from(HTML).toString('base64') }), doc({ html_gz: '%%%' }),
    ];
    for (const body of bad) expect((await post(body)).status).toBe(400);
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it('오래된 자료는 시간대가 달라도 409, 같은 시각은 다시 받는다', async () => {
    expect((await post(doc())).status).toBe(200);
    expect((await post(doc({ updated_at: '2026-12-29T05:59:59Z' }))).status).toBe(409);
    const again = await post(doc());
    expect(await again.json()).toEqual({ ok: true, updated_at: '2026-12-29T15:00:00+09:00' });
  });

  it('저장소를 읽지 못하면 덮어쓰지 않고 503', async () => {
    mocks.fail = true;
    expect((await post(doc())).status).toBe(503);
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it('과대 본문은 413, content-length가 없어도 끊는다', async () => {
    expect((await post('x'.repeat(4_000_001))).status).toBe(413);
    const request = new Request('http://x', { method: 'POST', body: 'x'.repeat(11) });
    expect(request.headers.get('content-length')).toBeNull();
    expect(await readLimited(request, 10)).toBeNull();
  });

  it('gzip 폭탄은 상한에서 끊는다', async () => {
    expect((await post(doc({}, '0'.repeat(31 * 1024 * 1024)))).status).toBe(413);
    expect(await checkUpload(doc(), Date.now(), 10)).toMatchObject({ ok: false, status: 413 });
  });
});

describe('VETO 화면', () => {
  it('비로그인은 자료가 있어도 404', async () => {
    mocks.stored = doc();
    const res = await GET(req());
    expect(res.status).toBe(404);
    expect(await res.text()).not.toContain('검증');
  });

  it('틀도 비로그인은 404, 로그인하면 sandbox iframe만 싣는다', async () => {
    expect((await SHELL(req())).status).toBe(404);
    mocks.admin = true;
    const res = await SHELL(req());
    const html = await res.text();
    expect(html).toContain('<iframe title="VETO" sandbox="allow-scripts">');
    const script = html.slice(html.indexOf('<script>') + 8, html.indexOf('</script>'));
    const hash = createHash('sha256').update(script).digest('base64');
    expect(res.headers.get('content-security-policy')).toContain(`script-src 'sha256-${hash}'`);
  });

  it('공유 키가 맞으면 로그인 없이 열리고, 틀리거나 설정이 없거나 짧으면 404', async () => {
    mocks.stored = doc();
    vi.stubEnv('VETO_SHARE_KEY', shareKey);
    for (const handler of [SHELL, GET]) {
      expect((await handler(req(`?key=${shareKey}`))).status).toBe(200);
      expect((await handler(req(`?key=${shareKey}x`))).status).toBe(404);
      expect((await handler(req('?key='))).status).toBe(404);
      expect((await handler(req())).status).toBe(404);
    }
    vi.stubEnv('VETO_SHARE_KEY', 'short');
    expect((await GET(req('?key=short'))).status).toBe(404);
    vi.stubEnv('VETO_SHARE_KEY', undefined);
    expect((await GET(req(`?key=${shareKey}`))).status).toBe(404);
  });

  it('자료 없음은 200 안내, 읽기 실패는 503', async () => {
    mocks.admin = true;
    const empty = await GET(req());
    expect(empty.status).toBe(200);
    expect(await empty.text()).toContain('아직 올라온 자료가 없습니다');
    mocks.fail = true;
    expect((await GET(req())).status).toBe(503);
  });

  it('압축을 푼 HTML을 격리 헤더와 함께 보낸다', async () => {
    mocks.admin = true;
    mocks.stored = doc();
    const res = await GET(req());
    expect(await res.text()).toBe(HTML);
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow, noarchive');
    const csp = res.headers.get('content-security-policy')!;
    expect(csp).toContain('sandbox allow-scripts;');
    expect(csp).not.toContain('allow-same-origin');
  });
});
