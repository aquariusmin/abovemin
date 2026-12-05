import type { Metadata } from 'next';
import Reveal from '@/components/motion/Reveal';
import { shareCard } from '@/lib/share-card';
import JsonLd from '@/components/JsonLd';
import { SITE_URL } from '@/lib/site';

const KOFI_URL = 'https://ko-fi.com/oddlytown';
const GITHUB_URL = 'https://github.com/aquariusmin/oddly-town';
// 베타는 pre-release라 /releases/latest에 잡히지 않는다. 정식 릴리스가 나오면 /releases/latest로 바꾸고,
// 아래 JSON-LD의 softwareVersion도 같이 고친다.
const RELEASE_URL = 'https://github.com/aquariusmin/oddly-town/releases/tag/v0.3.0-beta.2';
const INSTALL_URL = 'https://github.com/aquariusmin/oddly-town/blob/main/docs/INSTALL.md';

const TITLE = 'Oddly Town';
const DESCRIPTION =
  'Mac을 쓰는 동안 화면 구석에서 작은 픽셀 마을이 조용히 자라는 메뉴 막대 앱입니다. 무료·오픈소스이고, Ko-fi 후원으로 정식 앱 출시를 준비합니다.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/oddly-town' },
  ...shareCard({
    title: `${TITLE} | phorage`,
    description: DESCRIPTION,
    path: '/oddly-town',
    // 같은 폴더의 opengraph-image.tsx.
    images: [{ url: '/oddly-town/opengraph-image', width: 1200, height: 630, alt: 'Oddly Town — 화면 구석에서 자라는 작은 픽셀 마을' }],
  }),
};

const seasons = [
  { src: '/oddly-town/season-spring.png', label: '봄' },
  { src: '/oddly-town/season-autumn.png', label: '가을' },
  { src: '/oddly-town/season-winter.png', label: '겨울' },
];

const themes = [
  { src: '/oddly-town/theme-metro-10-night.png', label: 'Metropolis · 밤' },
  { src: '/oddly-town/theme-castle.png', label: 'Castle Town' },
  { src: '/oddly-town/theme-harbor-night.png', label: 'Harbor · 밤' },
  { src: '/oddly-town/theme-countryside.png', label: 'Countryside' },
  { src: '/oddly-town/theme-music-night.png', label: 'Music Quarter · 밤' },
  { src: '/oddly-town/theme-launch.png', label: 'Launch Town' },
];

const facts = ['macOS 14 이상', 'Apple Silicon · Intel', '무료 · 오픈소스', '네트워크 연결 없음'];

const milestones = [
  { label: 'Now', title: '공개 베타', body: '누구나 내려받을 수 있습니다. 공증 전이라 처음 한 번 "그래도 열기"를 눌러야 합니다.' },
  { label: 'Goal', title: 'Apple 개발자 등록', body: '1년 등록비입니다. 후원이 모이면 바로 등록합니다.' },
  { label: 'Next', title: '정식 앱 출시', body: '공증을 받은 빌드를 냅니다. 경고 없이 더블클릭으로 열립니다.' },
];

/**
 * 픽셀 아트는 원본 크기(280×120)로 /public에서 내려주고 CSS로 키운다.
 * `next/image`의 커스텀 로더는 Cloudinary 사진용이라 쓰지 않는다 — 리샘플하면 픽셀이 뭉개진다.
 */
function Pixel({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} width={280} height={120} loading="lazy" decoding="async" className={`pixel-art block h-auto w-full ${className}`} />
  );
}

// 앱의 주민 셋(mori·pip·juno). 프레임은 9×9 원본, 화면에서 3배.
const residents = ['mori', 'pip', 'juno'] as const;

function ResidentFrame({ name, frame, className }: { name: string; frame: string; className: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/oddly-town/resident-${name}-${frame}.png`}
      alt=""
      width={9}
      height={9}
      className={`pixel-art absolute inset-0 h-[27px] w-[27px] ${className}`}
    />
  );
}

function KofiIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8z" />
      <path d="M17 9h1.5a2.5 2.5 0 0 1 0 5H17" />
      <path d="M8 3v2M12 3v2" />
    </svg>
  );
}

export default function OddlyTownPage() {
  return (
    <main className="min-h-screen bg-canvas text-ink-body">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: 'Oddly Town',
          description: DESCRIPTION,
          url: `${SITE_URL}/oddly-town`,
          image: `${SITE_URL}/oddly-town/town-day.png`,
          applicationCategory: 'LifestyleApplication',
          operatingSystem: 'macOS 14 이상',
          softwareVersion: '0.3.0-beta.2',
          downloadUrl: RELEASE_URL,
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' },
          sameAs: [GITHUB_URL, KOFI_URL],
        }}
      />
      <div className="mx-auto max-w-[1120px] px-5 pt-14 sm:px-6 md:px-10 md:pt-24">
        {/* Hero */}
        <section className="grid items-center gap-10 md:grid-cols-[5fr_7fr] md:gap-14">
          <Reveal y={16}>
            <p className="eyebrow text-muted-foreground">A small Mac app · Beta</p>
            <h1 className="font-serif mt-4 text-5xl font-medium leading-none tracking-tight text-ink md:text-6xl">Oddly Town</h1>
            <p className="font-serif mt-4 text-xl italic text-primary">Less Distraction, More Life.</p>
            <p className="mt-6 break-keep text-base leading-[1.8] text-ink-body">
              Mac을 쓰는 동안 화면 한쪽 구석에서 작은 픽셀 마을이 조용히 자랍니다. 주민은 산책하고 이야기하다가 밤이 되면 집으로
              돌아갑니다. 알림도, 점수도 없습니다.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={KOFI_URL} className="btn-primary" target="_blank" rel="noopener noreferrer">
                <KofiIcon />
                Ko-fi에서 후원하기
              </a>
              <a href={RELEASE_URL} className="btn-outline" target="_blank" rel="noopener noreferrer">
                베타 내려받기 · 0.3.0 beta 2
              </a>
            </div>
            <p className="mt-3 break-keep text-xs leading-relaxed text-muted-foreground">
              공증 전 베타라 처음 한 번은 &ldquo;그래도 열기&rdquo;를 눌러야 합니다.{' '}
              <a href={INSTALL_URL} className="underline underline-offset-2 hover:text-foreground" target="_blank" rel="noopener noreferrer">
                설치 안내
              </a>
              {' · '}
              <a href={GITHUB_URL} className="underline underline-offset-2 hover:text-foreground" target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            </p>
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="요구 사항">
              {facts.map(f => (
                <li key={f} className="rounded-full border border-hairline bg-card px-3 py-1 text-xs text-slate">{f}</li>
              ))}
            </ul>
          </Reveal>
          <Reveal y={16} delay={0.08}>
            <div className="card-hair p-3 sm:p-4">
              <Pixel src="/oddly-town/town-day.png" alt="낮의 Oddly Town. 집 다섯 채와 깃발 줄 아래로 주민 두 명이 걷고 있습니다." className="rounded-lg" />
            </div>
          </Reveal>
        </section>

        {/* Seasons */}
        <section className="mt-20 border-t border-hairline pt-12 md:mt-28 md:pt-14">
          <p className="eyebrow text-muted-foreground">Seasons</p>
          <h2 className="font-display-ko mt-3 text-2xl font-medium tracking-tight text-ink md:text-3xl">계절이 바뀝니다</h2>
          <p className="mt-2 max-w-[620px] break-keep text-[15px] leading-relaxed text-slate">
            날짜에 따라 나무 색이 바뀌고, 겨울에는 지붕에 눈이 쌓입니다.
          </p>
          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            {seasons.map(s => (
              <figure key={s.label}>
                <div className="overflow-hidden rounded-xl border border-hairline">
                  <Pixel src={s.src} alt={`${s.label}의 마을`} />
                </div>
                <figcaption className="mt-2 text-xs text-muted-foreground">{s.label}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Themes */}
        <section className="mt-20 border-t border-hairline pt-12 md:mt-28 md:pt-14">
          <p className="eyebrow text-muted-foreground">Themes</p>
          <h2 className="font-display-ko mt-3 text-2xl font-medium tracking-tight text-ink md:text-3xl">쓰는 앱에 따라 마을 뒤가 달라집니다</h2>
          <p className="mt-2 max-w-[620px] break-keep text-[15px] leading-relaxed text-slate">
            코드를 많이 쓰면 도시가, 음악을 들으면 공연장이 섭니다. 테마는 열한 가지이고 서로 섞이기도 합니다. 활동 기반 테마와
            로그인 시 자동 실행은 첫 실행 때 한 번에 켤 수 있습니다(처음에는 둘 다 체크되어 있습니다). &lsquo;Start the
            Town&rsquo;을 누르기 전에는 어떤 앱을 쓰는지 기록하지 않습니다.
          </p>
          <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-3">
            {themes.map(t => (
              <figure key={t.label}>
                <div className="overflow-hidden rounded-xl border border-hairline">
                  <Pixel src={t.src} alt={`${t.label} 테마의 마을`} />
                </div>
                <figcaption className="mt-2 text-xs text-muted-foreground">{t.label}</figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-5 break-keep text-xs text-muted-foreground">
            이미지는 코드로 렌더링한 에셋 프리뷰입니다. 실제 앱 화면과 조금 다를 수 있습니다.
          </p>
        </section>
      </div>

      {/* Support */}
      <section className="band-cream mt-20 py-16 md:mt-28 md:py-20" aria-labelledby="support">
        <div className="mx-auto max-w-[1120px] px-5 sm:px-6 md:px-10">
          <div className="grid gap-8 md:grid-cols-[7fr_5fr] md:items-end">
            <div>
              <p className="eyebrow text-muted-foreground">Support · Road to 1.0</p>
              <h2 id="support" className="font-display-ko mt-3 break-keep text-3xl font-medium tracking-tight text-ink md:text-4xl">
                마을이 정식으로 문을 열 수 있게 도와주세요
              </h2>
              <p className="mt-4 max-w-[600px] break-keep text-[15px] leading-[1.8] text-ink-body">
                Oddly Town은 혼자 만드는 무료 앱입니다. 커피 몇 잔이 모이면 Apple 개발자로 등록하고, 경고 없이 바로 열리는 정식 앱을
                내놓겠습니다. 광고와 결제는 앞으로도 넣지 않습니다.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 md:justify-end">
              <a href={KOFI_URL} className="btn-primary" target="_blank" rel="noopener noreferrer">
                <KofiIcon />
                Ko-fi에서 커피 한 잔 후원하기
              </a>
            </div>
          </div>

          {/* Goal track: three residents walk from "Now" to the goal, cheer, and start over. It shows the
              direction, not an amount: the bar is never filled, because the site does not
              know how much has been raised (Ko-fi does). Hidden when the steps stack. */}
          <div className="card-hair mt-10 p-5 sm:p-8">
            <div className="relative hidden h-10 sm:block" aria-hidden>
              <div className="absolute inset-x-0 bottom-1 h-[3px] rounded-full bg-[var(--cream-deep)]" />
              {[0, 34.6, 69.3].map((left, i) => (
                <span
                  key={left}
                  className={`absolute bottom-0 h-[11px] w-[11px] rounded-full border-2 ${i === 1 ? 'border-primary bg-[var(--moss)]' : 'border-[var(--cream-deep)] bg-card'}`}
                  style={{ left: `${left}%` }}
                />
              ))}
              {/* Leading resident stops just before the goal dot (34.6%). 3 × 27px + 2 × 6px gaps = 93px. */}
              <div className="ot-walker absolute inset-x-0 bottom-[9px]" style={{ ['--ot-walk-to' as string]: 'calc(34.6% - 96px)' }}>
                <div className="flex w-fit gap-1.5">
                  {residents.map(name => (
                    <span key={name} className="relative block h-[27px] w-[27px]">
                      <span className="ot-walking absolute inset-0">
                        <ResidentFrame name={name} frame="walkA" className="ot-frame-a" />
                        <ResidentFrame name={name} frame="walkB" className="ot-frame-b" />
                      </span>
                      <span className="ot-cheering absolute inset-0">
                        <ResidentFrame name={name} frame="cheer" className="ot-frame-a" />
                        <ResidentFrame name={name} frame="idle" className="ot-frame-b" />
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <ol className="grid gap-6 sm:mt-5 sm:grid-cols-3">
              {milestones.map((m, i) => (
                <li key={m.label} className="break-keep">
                  <p className={`eyebrow ${i === 1 ? 'text-primary' : 'text-muted-foreground'}`}>
                    {String(i + 1).padStart(2, '0')} · {m.label}
                  </p>
                  <p className="mt-2 text-lg font-medium text-ink">
                    {m.title}
                    {i === 1 && <span className="ml-2 text-primary">$99</span>}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate">{m.body}</p>
                </li>
              ))}
            </ol>
          </div>
          <p className="mt-4 break-keep text-xs text-muted-foreground">
            후원은 Ko-fi에서 받습니다. 모인 금액과 진행 상황은 Ko-fi 페이지에서 볼 수 있습니다.
          </p>
        </div>
      </section>
    </main>
  );
}
