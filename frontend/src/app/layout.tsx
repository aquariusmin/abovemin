import type { Metadata, Viewport } from 'next';
import {
  Fraunces,
  IBM_Plex_Sans,
  IBM_Plex_Sans_KR,
  IBM_Plex_Mono,
} from 'next/font/google';
import './globals.css';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import SiteAnalytics from '@/components/SiteAnalytics';
import { GA_MEASUREMENT_ID } from '@/lib/site';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import ThemeShell from '@/components/ThemeShell';
import MotionProvider from '@/components/motion/MotionProvider';
import { SITE_URL } from '@/lib/site';
import { hasPublishedNotes } from '@/lib/supabase';

/* Type system — see DESIGN.md § Typography.

   Display  Fraunces (Latin only) — old-style serif with a little optical wonk.
   Everything else  IBM Plex Sans · Sans KR · Mono — one designed superfamily.

   Korean is served by exactly ONE webfont family, deliberately. Google's Korean
   faces ship ~2,500 glyphs split across ~94 unicode-range subsets, so a second
   Korean family would roughly double both the @font-face count and the bytes a
   Korean page pulls (measured: 157–393 KB per route for this one family, with
   preloading off — see the note on `korean` below, which is what keeps that
   number from being 1.8 MB). Plex Sans KR therefore does both display and body
   duty; Fraunces stays Latin-only and never triggers a Korean download. Korean
   headlines set in Plex Sans KR 600 sit beside Latin headlines in Fraunces —
   the two voices alternate by section, not inside a line, which is where a
   mixed pairing would actually show. */

const display = Fraunces({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-display',
  display: 'swap',
});

const body = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-body',
  display: 'swap',
});

// The single Korean face — resolves Korean glyphs for both type stacks.
//
// `preload: false` is load-bearing, and it is the one setting on this page that
// is worth more than every other byte decision here combined.
//
// Google splits its Korean faces into ~94 unicode-range subsets, so three
// weights of this family alone emit 282 @font-face rules. next/font preloads
// the whole set — `subsets: ['latin']` does not narrow it, measured — and a
// `<link rel=preload>` is unconditional: it defeats the very unicode-range
// mechanism that is supposed to keep a Korean page from downloading all of
// Korean. Measured on a cold cache, every route shipped 187 preload tags and
// pulled ~1.8 MB of woff2, roughly three quarters of the page's total weight.
//
// With preloading off the browser resolves the @font-face rules the ordinary
// way and fetches only the subsets the page's glyphs actually land in:
// ~12–44 files and 157–393 KB depending on the route, with the page total
// falling from ~2.4 MB to ~0.85 MB on the home page. `display: 'swap'` is what
// makes that safe — the fallback paints immediately and the real face swaps in.
const korean = IBM_Plex_Sans_KR({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-korean',
  display: 'swap',
  preload: false,
});

// 600 is worth its bytes even though the weight budget is otherwise tight.
// Measured: +32 KB on disk across five unicode-range subsets, of which a page
// actually downloads only `latin` — against the 150–330 KB a Korean weight
// would cost. It earns that by carrying every emphasised mono label: table
// headers, status chips, stat values, the Lab's whole data surface.
//
// Not preloaded. What stays preloaded is exactly what the first paint's large
// text is set in: Fraunces (the hero <h1>) and Plex Sans (body, nav) — both
// ship as one variable file each, so that is two requests. Mono is static, one
// file per weight, and preloading it put three more High-priority woff2 in the
// queue ahead of the hero photograph (Lighthouse: 5 preloads, ~106 KB, LCP
// 4.9 s). Above the fold mono only carries the 11px eyebrow; `swap` paints it
// in the fallback mono and the real face arrives through the ordinary
// @font-face discovery a beat later — a shift nobody reads, against an LCP
// image that no longer shares its first round trips with three font files.
const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
  preload: false,
});

// 라이트 테마 하나뿐인 사이트라는 것을 HTML이 그려지기 전에 알린다(`globals.css`의
// `:root { color-scheme }`과 짝). `only`는 크롬 자동 다크 모드가 사진 페이지를
// 어둡게 바꾸지 못하게 한다.
export const viewport: Viewport = {
  colorScheme: 'only light',
};

export const metadata: Metadata = {
  // 검색엔진 소유 확인(공개 값). Google Search Console, 네이버 서치어드바이저.
  verification: {
    google: 'L_HsX47Bn21z7Sq-ycZHZKu8lipFt7oz4jvJm0f7xy8',
    other: { 'naver-site-verification': '28c6398fac3a8afddb616670cd9a4936e09d1ef1' },
  },
  title: {
    default: 'phorage — Collecting the Winter Light',
    template: '%s | phorage',
  },
  description: '여행지와 일상에서 찍은 사진 아카이브. 그 사진으로 만든 엽서와 달력도 판매합니다.',
  metadataBase: new URL(SITE_URL),
  // Note: OG/Twitter images are auto-generated by src/app/opengraph-image.tsx
  // (file convention). Don't reference a static /og-image.png that doesn't exist.
  openGraph: {
    title: 'phorage — Collecting the Winter Light',
    description: '여행지와 일상에서 찍은 사진 아카이브. 그 사진으로 만든 엽서와 달력도 판매합니다.',
    siteName: 'phorage',
    locale: 'ko_KR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'phorage — Collecting the Winter Light',
    description: '여행지와 일상에서 찍은 사진 아카이브.',
  },
  robots: { index: true, follow: true },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // 푸터의 Notes 링크. 캐시된 값이고(`NOTES_PRESENCE_TAG`), 실패하면 링크를
  // 숨긴다 — 푸터 한 줄 때문에 모든 페이지가 렌더에 실패할 수는 없다.
  // Copy preview runs without a database; keep this opt-in and development-only.
  const isLocalPortfolioPreview =
    process.env.NODE_ENV === 'development' && process.env.PORTFOLIO_COPY_PREVIEW === '1';
  const hasNotes = isLocalPortfolioPreview
    ? false
    : await hasPublishedNotes().catch(() => false);
  return (
    <html
      lang="ko"
      className={`${display.variable} ${body.variable} ${korean.variable} ${mono.variable}`}
    >
      <ThemeShell>
        <a href="#main-content" className="skip-link">본문 바로가기</a>
        <Nav />
        <div id="main-content" className="flex-grow bg-canvas pt-[72px] md:pt-[88px]">
          <MotionProvider>{children}</MotionProvider>
        </div>
        <Footer hasNotes={hasNotes} />
        {/* 방문 통계와 실사용자 Core Web Vitals.

            /portfolio는 URL로만 건네는 페이지다 — 열렸는지, 어디까지 읽혔는지,
            인쇄 화면까지 갔는지 알 방법이 지금까지 없었다. 지원 후 팔로업에
            실제로 쓰는 정보다.

            Speed Insights를 같이 두는 이유는 폰트 preload를 들어낸 변경(홈
            2.4 MB → 0.85 MB)이 실험실 수치라서다. 현장에서 확인되지 않으면
            그냥 주장이다.

            둘 다 같은 오리진(`/_vercel/…`)에서 스크립트를 받고 같은 곳으로
            비콘을 보내므로 CSP를 손댈 필요가 없다. 쿠키도 쓰지 않는다. */}
        {!isLocalPortfolioPreview && (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        )}
        {/* Google Analytics는 운영 배포에서만. 미리보기·로컬 방문은 세지 않는다. */}
        {process.env.VERCEL_ENV === 'production' && <SiteAnalytics gaId={GA_MEASUREMENT_ID} />}
      </ThemeShell>
    </html>
  );
}
