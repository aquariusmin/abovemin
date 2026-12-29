import 'server-only';
import { isAdminRequest, passwordMatches } from '@/lib/auth';

// 팀원 공유 링크(`?key=`) 또는 관리자 세션. 링크를 끊으려면 VETO_SHARE_KEY를 바꾸고 재배포한다.
const MIN_KEY_LENGTH = 32;

export async function canView(request: Request): Promise<boolean> {
  const expected = process.env.VETO_SHARE_KEY;
  const key = new URL(request.url).searchParams.get('key');
  if (key && expected && expected.length >= MIN_KEY_LENGTH && passwordMatches(key, expected)) return true;
  return isAdminRequest();
}
