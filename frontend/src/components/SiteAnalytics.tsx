'use client';

import { GoogleAnalytics } from '@next/third-parties/google';
import { usePathname } from 'next/navigation';
import { isAdminPath } from '@/lib/chrome';

/**
 * Google Analytics 4. 운영 배포에서만 켠다(레이아웃이 판정해 넘긴다) — 미리보기와
 * 로컬은 통계를 흐리지 않는다. /admin으로 바로 들어오면 아예 싣지 않는다.
 * (다른 페이지에서 불러온 뒤 화면 전환으로 /admin에 가면 이미 실린 gtag가 그 이동을 셀 수 있다.)
 * CSP에 googletagmanager.com과 google-analytics.com이 열려 있어야 한다(next.config.ts).
 */
export default function SiteAnalytics({ gaId }: { gaId: string }) {
  const pathname = usePathname();
  if (isAdminPath(pathname)) return null;
  return <GoogleAnalytics gaId={gaId} />;
}
