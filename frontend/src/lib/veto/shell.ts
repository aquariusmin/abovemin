import { createHash } from 'crypto';
import { BASE_HEADERS } from './payload';

// 틀 페이지. 올라온 문서는 안쪽 sandbox iframe(/lab/veto/view)에서만 돈다.
// 왜 틀이 필요한가: sandbox 문서가 스스로 새로고침하면 출처가 "null"이라 SameSite=Strict 관리자 쿠키가
// 빠지고 404가 된다. 안쪽 문서가 'veto:reload'를 보내면 같은 출처인 이 틀이 대신 다시 불러온다.
const SCRIPT = `
// 공유 링크의 ?key=를 안쪽 요청에도 넘긴다.
const src = '/lab/veto/view' + location.search;
const frame = document.querySelector('iframe');
let last = 0;
addEventListener('message', event => {
  if (event.source !== frame.contentWindow || event.data !== 'veto:reload') return;
  const now = Date.now();
  if (now - last < 5000) return;
  last = now;
  frame.src = src;
});
frame.src = src;
`;

export const SHELL_HTML = `<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>VETO</title>
<style>html,body{margin:0;height:100%}iframe{display:block;border:0;width:100%;height:100dvh}</style>
<iframe title="VETO" sandbox="allow-scripts"></iframe>
<script>${SCRIPT}</script>
</html>`;

// frame-src 'self'는 안쪽 문서가 자기 자신을 외부 주소로 이동시켜 데이터를 내보내는 것도 막는다.
export const SHELL_HEADERS: Record<string, string> = {
  ...BASE_HEADERS,
  'Content-Security-Policy': [
    "default-src 'none'",
    `script-src 'sha256-${createHash('sha256').update(SCRIPT).digest('base64')}'`,
    "style-src 'unsafe-inline'",
    "frame-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; '),
  'X-Frame-Options': 'DENY',
};
