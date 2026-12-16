import Image from 'next/image';
import Link from 'next/link';
import { cloudinary } from '@/lib/cloudinary';
import { placeholderStyle } from '@/components/photo-placeholder';
import Reveal from '@/components/motion/Reveal';
import { displayFace } from '@/lib/typography';

interface AlbumCard {
  slug: string;
  cover: string;
  title: string;
  photo_count: number;
  /** "2017 – 2025". 연도가 없는 앨범은 null. */
  years: string | null;
  width?: number | null;
  height?: number | null;
}

/** 전시실 번호. 로마 숫자는 열두 개까지만 — 그 뒤로는 아라비아 숫자. */
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const numeral = (i: number) => NUMERALS[i] ?? String(i + 1);

/**
 * 앨범 하나가 전시실 하나다. 표지를 벽에 건 사진처럼 제 비율로 크게 걸고,
 * 그 아래에 작품 설명판처럼 번호·제목·연도·점수를 단다. 자르지 않는다.
 */
export default function ArchiveGrid({ albums }: { albums: AlbumCard[] }) {
  return (
    <ol className="mx-auto max-w-[1400px]">
      {albums.map((album, i) => (
        <AlbumRoom key={album.slug} album={album} index={i} />
      ))}
    </ol>
  );
}

function AlbumRoom({ album, index }: { album: AlbumCard; index: number }) {
  // 비율을 모르면 3:2로 칸을 잡는다 — 사진이 오면 실제 비율이 이긴다(`aspectRatio: auto …`).
  const w = album.width ?? 1500;
  const h = album.height ?? 1000;
  // 높이 상한(72svh ≈ 650px) 안에서 그려지는 폭. 가로 사진은 칸 폭이 먼저 막는다.
  const drawn = Math.min(1100, Math.round((w / h) * 650));

  return (
    <li className="py-14 md:py-24 first:pt-0">
      <Reveal y={24} duration={0.8} amount={0.2}>
        <Link href={`/archive/${album.slug}`} className="group block">
          <figure className="flex flex-col items-center">
            <div style={placeholderStyle(album.cover)} className="shadow-hung max-w-full">
              <Image
                src={cloudinary(album.cover, { width: 1600 })}
                alt={album.title}
                width={w}
                height={h}
                sizes={`(min-width: 1024px) ${drawn}px, calc(100vw - 40px)`}
                className="block h-auto w-auto max-w-full max-h-[64svh] md:max-h-[72svh] transition-[filter] duration-500 group-hover:brightness-[1.04]"
                style={{ aspectRatio: `auto ${w} / ${h}` }}
                loading={index === 0 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : undefined}
              />
            </div>

            {/* 설명판: 번호, 제목, 연도 · 점수. */}
            <figcaption className="mt-7 md:mt-9 flex flex-col items-center gap-1.5 text-center">
              <span className="font-serif text-sm text-muted-foreground tabular-nums">{numeral(index)}</span>
              <h2
                className={`${displayFace(album.title)} text-2xl md:text-3xl font-normal tracking-tight text-ink transition-colors group-hover:text-primary`}
              >
                {album.title}
              </h2>
              <p className="label-ko tabular-nums text-slate">
                {album.years && <>{album.years}&nbsp;·{' '}</>}
                {album.photo_count}점
              </p>
            </figcaption>
          </figure>
        </Link>
      </Reveal>
    </li>
  );
}
