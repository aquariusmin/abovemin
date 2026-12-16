import Image from 'next/image';
import Link from 'next/link';
import { cloudinary } from '@/lib/cloudinary';
import { displayFace } from '@/lib/typography';
import Reveal from '@/components/motion/Reveal';
import Snowfall from './Snowfall';

/** 전시실 하나 = 공개된 앨범 하나. */
interface Room {
  slug: string;
  title: string;
  /** "2017 – 2025". 연도가 없는 앨범은 null. */
  years: string | null;
}

interface HomeContentProps {
  /** 겨울 장식 기간이면 눈을 그린다(`lib/season.ts`). */
  winter?: boolean;
  heroImage: string;
  /** Delivered width ÷ height of the hero photo. The frame is built from it. */
  heroAspect: number;
  title: string;
  subtitle: string;
  /** 아카이브 전체의 연도 범위. */
  span: string | null;
  rooms: Room[];
  hasShop: boolean;
}

/** 전시실 번호. 로마 숫자는 열두 개까지만 — 그 뒤로는 아라비아 숫자. */
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const numeral = (i: number) => NUMERALS[i] ?? String(i + 1);

/**
 * 홈은 전시의 입구다. 벽에 걸린 사진 한 장과 전시 제목, 그리고 전시실 안내.
 * 사진 띠·개수·"새로 나온" 같은 목록은 두지 않는다 — 사진은 안(`/archive`)에 있다.
 */
export default function HomeContent({
  winter = false,
  heroImage,
  heroAspect,
  title,
  subtitle,
  span,
  rooms,
  hasShop,
}: HomeContentProps) {
  // 세로 사진은 벽 높이(약 74svh)가 폭을 정하고, 가로 사진은 칸 폭이 정한다.
  const heroWidth = Math.min(1400, Math.round(heroAspect * 760));

  return (
    <main className="relative bg-canvas text-ink-body" data-winter={winter || undefined}>
      {winter && <Snowfall />}

      {/* ── 입구: 전시 제목 벽과 걸린 사진 한 장 ───────────────────────── */}
      <section className="px-5 sm:px-6 md:px-10 pt-8 md:pt-12 pb-20 md:pb-28 lg:min-h-[calc(100svh-88px)] lg:flex lg:items-center">
        <div className="mx-auto w-full max-w-[1400px] grid gap-10 md:gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20 lg:items-center">
          {/* 사진이 먼저 온다(작은 화면에서 첫 화면). 큰 화면에서는 오른쪽 벽에 건다. */}
          <figure className="lg:order-2 flex justify-center">
            <Image
              src={cloudinary(heroImage, { width: 1600 })}
              alt="phorage 대표 사진"
              width={Math.round(heroAspect * 1000)}
              height={1000}
              quality={90}
              className="block h-auto w-auto max-w-full max-h-[62svh] lg:max-h-[74svh] shadow-hung"
              sizes={`(min-width: 1024px) ${Math.min(heroWidth, 820)}px, calc(100vw - 40px)`}
              /* 화면 위쪽의 사진 한 장이자 사이트의 LCP. `preload`만으로는 우선순위가 오르지 않는다. */
              preload
              fetchPriority="high"
            />
          </figure>

          <div className="hero-rise lg:order-1 flex flex-col lg:self-stretch lg:justify-between lg:py-4">
            <div>
              {/* 관리 화면에서 바꾸는 문구라 <br/> 없이 `text-balance`로 줄을 고른다. */}
              <h1 className={`${displayFace(title)} font-normal tracking-tight leading-[1.02] text-[clamp(2.5rem,5.4vw,5.5rem)] text-ink text-balance max-w-[12ch]`}>
                {title}
              </h1>
              <p className="mt-6 md:mt-8 text-base md:text-lg leading-relaxed text-slate max-w-[34ch]">
                {subtitle}
              </p>
            </div>

            <div className="mt-12 lg:mt-0 flex flex-wrap items-end justify-between gap-x-10 gap-y-6 border-t border-ink/15 pt-5">
              {span && <p className="font-serif text-lg tabular-nums text-ink">{span}</p>}
              <Link href="/archive" className="link-underline text-[15px] text-ink">
                전시 보기
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── 전시 안내: 전시실(앨범) 목록 ───────────────────────────────── */}
      {rooms.length > 0 && (
        <section aria-labelledby="rooms-title" className="px-5 sm:px-6 md:px-10 pb-24 md:pb-36">
          <div className="mx-auto max-w-[1400px] grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
            <Reveal y={16} duration={0.7}>
              <h2 id="rooms-title" className="label-ko text-slate lg:sticky lg:top-32">
                전시 안내
              </h2>
            </Reveal>

            <ol className="border-t border-ink/15">
              {rooms.map((room, i) => (
                <Reveal as="li" key={room.slug} y={16} duration={0.7} amount={0.4}>
                  <Link
                    href={`/archive/${room.slug}`}
                    className="group grid grid-cols-[2.75rem_minmax(0,1fr)_auto] md:grid-cols-[4rem_minmax(0,1fr)_auto] items-baseline gap-x-4 border-b border-ink/15 py-6 md:py-8"
                  >
                    <span className="font-serif text-base md:text-lg text-muted-foreground tabular-nums">
                      {numeral(i)}
                    </span>
                    <span
                      className={`${displayFace(room.title)} text-2xl md:text-4xl font-normal tracking-tight text-ink transition-[color,transform] duration-300 group-hover:text-primary group-hover:translate-x-1`}
                    >
                      {room.title}
                    </span>
                    <span className="label-ko tabular-nums text-slate">{room.years}</span>
                  </Link>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* ── 아트숍: 출구 옆 작은 안내 ─────────────────────────────────── */}
      {hasShop && (
        <section className="px-5 sm:px-6 md:px-10 pb-24 md:pb-32">
          <Reveal
            y={16}
            duration={0.7}
            className="mx-auto max-w-[1400px] grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20 items-baseline"
          >
            <h2 className="label-ko text-slate">아트숍</h2>
            <p className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 text-base md:text-lg text-ink-body">
              <span>사진으로 만든 인화물·엽서·달력을 판매합니다.</span>
              <Link href="/shop" className="link-underline text-[15px] text-ink">
                숍으로
              </Link>
            </p>
          </Reveal>
        </section>
      )}
    </main>
  );
}
