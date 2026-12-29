import { isAdminRequest } from '@/lib/auth';
import { SHELL_HEADERS, SHELL_HTML } from '@/lib/veto/shell';

// 본인 전용. 관리자 세션이 없으면 404 — 메뉴·sitemap·robots.txt 어디에도 적지 않는다.
export async function GET() {
  if (!(await isAdminRequest())) return new Response('Not Found', { status: 404, headers: SHELL_HEADERS });
  return new Response(SHELL_HTML, { headers: SHELL_HEADERS });
}
