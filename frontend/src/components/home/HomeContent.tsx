import Image from 'next/image';
import { cloudinary } from '@/lib/cloudinary';
import { displayFace } from '@/lib/typography';
import Link from 'next/link';
import PhotoMorph from '@/components/motion/PhotoMorph';
import Snowfall from './Snowfall';
import AlbumIndex, { type IndexAlbum } from './AlbumIndex';

interface HomeContentProps {
  /** 겨울 장식 기간이면 눈을 그린다(`lib/season.ts`). */
  winter?: boolean;
  heroImage: string;
  /** Delivered width ÷ height of the hero photo. The frame is built from it. */
  heroAspect: number;
  /** 시간대 사진일 때만: 그 사진의 페이지, 대체 텍스트, "장소 · 21:34". 고른 사진이면 null. */
  heroPhoto?: { id: number; href: string; alt: string; caption: string } | null;
  title: string;
  /** 아카이브 전체의 연도 범위. */
  span: string | null;
  albums: IndexAlbum[];
}

/**
 * 홈은 사이트의 입구다. 벽에 건 사진 한 장, 제목, 연도, 그리고 앨범 목록뿐.
 * 사진 띠·개수·"새로 나온" 같은 목록과 설명 문장은 두지 않는다 — 사진은 `/archive`에 있다.
 */
export default function HomeContent({
  winter = false,
  heroImage,
  heroAspect,
  heroPhoto = null,
  title,
  span,
  albums,
}: HomeContentProps) {
  // 세로 사진은 벽 높이(약 74svh)가 폭을 정하고, 가로 사진은 칸 폭이 정한다.
  const heroWidth = Math.min(1400, Math.round(heroAspect * 760));

  const hero = (alt: string) => (
    <Image
      src={cloudinary(heroImage, { width: 1600 })}
      alt={alt}
      width={Math.round(heroAspect * 1000)}
      height={1000}
      quality={90}
      className="block h-auto w-auto max-w-full max-h-[62svh] lg:max-h-[74svh] shadow-hung"
      sizes={`(min-width: 1024px) ${Math.min(heroWidth, 820)}px, calc(100vw - 40px)`}
      /* 화면 위쪽의 사진 한 장이자 사이트의 LCP. `preload`만으로는 우선순위가 오르지 않는다. */
      preload
      fetchPriority="high"
    />
  );

  return (
    <main className="relative bg-canvas text-ink-body" data-winter={winter || undefined}>
      {winter && <Snowfall />}

      {/* ── 입구: 걸어 둔 사진 한 장과 제목 ─────────────────────────────── */}
      <section className="px-5 sm:px-6 md:px-10 pt-8 md:pt-12 pb-20 md:pb-28 lg:min-h-[calc(100svh-88px)] lg:flex lg:items-center">
        <div className="mx-auto w-full max-w-[1400px] grid gap-10 md:gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20 lg:items-center">
          {/* 사진이 먼저 온다(작은 화면에서 첫 화면). 큰 화면에서는 오른쪽 벽에 건다. */}
          <figure className="lg:order-2 flex flex-col items-center">
            {heroPhoto ? (
              <Link href={heroPhoto.href} className="group block max-w-full">
                <PhotoMorph id={heroPhoto.id}>{hero(heroPhoto.alt)}</PhotoMorph>
                {heroPhoto.caption && (
                  <figcaption className="mt-4 label-ko tabular-nums text-slate transition-colors group-hover:text-primary">
                    {heroPhoto.caption}
                  </figcaption>
                )}
              </Link>
            ) : (
              hero('phorage 대표 사진')
            )}
          </figure>

          <div className="hero-rise lg:order-1 flex flex-col lg:self-stretch lg:justify-between lg:py-4">
            <div>
              {/* 관리 화면에서 바꾸는 문구라 <br/> 없이 `text-balance`로 줄을 고른다. */}
              <h1 className={`${displayFace(title)} font-normal tracking-tight leading-[1.02] text-[clamp(2.5rem,5.4vw,5.5rem)] text-ink text-balance max-w-[12ch]`}>
                {title}
              </h1>
            </div>

            {span && (
              <p className="mt-10 lg:mt-0 border-t border-ink/15 pt-5 font-serif text-lg tabular-nums text-ink">{span}</p>
            )}
          </div>
        </div>
      </section>

      {/* ── 앨범 목록 ──────────────────────────────────────────────────── */}
      {albums.length > 0 && (
        <section aria-labelledby="albums-title" className="px-5 sm:px-6 md:px-10 pb-24 md:pb-36">
          <AlbumIndex albums={albums} />
        </section>
      )}

    </main>
  );
}
