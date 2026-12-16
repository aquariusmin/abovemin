"use client";

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { cloudinary } from '@/lib/cloudinary';
import { displayFace } from '@/lib/typography';
import Reveal from '@/components/motion/Reveal';

export interface IndexAlbum {
  slug: string;
  title: string;
  /** "2017 – 2025". 연도가 없는 앨범은 null. */
  years: string | null;
  cover: string;
  width: number | null;
  height: number | null;
}

/** 비율을 모르는 표지는 3:2로 칸을 잡는다 — 사진이 오면 실제 비율이 이긴다. */
const size = (album: IndexAlbum) => ({ w: album.width ?? 1500, h: album.height ?? 1000 });

/**
 * 홈의 앨범 목록. 큰 화면에서는 이름에 포인터나 포커스가 닿으면 왼쪽 칸에 그 앨범의
 * 표지가 걸린다(자르지 않고 제 비율로). 작은 화면에는 호버가 없으므로 줄마다 작은 표지를 단다.
 */
export default function AlbumIndex({ albums }: { albums: IndexAlbum[] }) {
  const [active, setActive] = useState(0);

  return (
    <div className="mx-auto max-w-[1400px] grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
      <h2 id="albums-title" className="sr-only">앨범</h2>

      {/* 표지는 모두 같은 칸에 겹쳐 두고 불투명도만 바꾼다 — 바꿀 때 새로 불러오지 않는다. */}
      {/* 목록과 같은 높이의 칸 한가운데에 건다. */}
      <div aria-hidden className="hidden lg:block lg:relative">
        <div className="absolute inset-0 grid grid-rows-[minmax(0,1fr)] grid-cols-[minmax(0,1fr)] place-items-center">
          {albums.map((album, i) => {
            const { w, h } = size(album);
            return (
              <Image
                key={album.slug}
                src={cloudinary(album.cover, { width: 900 })}
                alt=""
                width={w}
                height={h}
                sizes="(min-width: 1480px) 460px, 32vw"
                loading="lazy"
                className={`[grid-area:1/1] block h-auto w-auto max-h-full max-w-full shadow-hung transition-opacity duration-500 ease-out ${
                  i === active ? 'opacity-100' : 'opacity-0'
                }`}
                style={{ aspectRatio: `auto ${w} / ${h}` }}
              />
            );
          })}
        </div>
      </div>

      <ol className="border-t border-ink/15">
        {albums.map((album, i) => {
          const { w, h } = size(album);
          return (
            <Reveal as="li" key={album.slug} y={16} duration={0.7} amount={0.4}>
              <Link
                href={`/archive/${album.slug}`}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                data-active={i === active || undefined}
                className="group flex items-center gap-x-4 md:gap-x-6 border-b border-ink/15 py-5 md:py-8"
              >
                {/* 폭이 다른 표지라도 제목이 한 줄로 맞게, 같은 폭의 칸에 왼쪽으로 붙인다. */}
                <span className="lg:hidden flex w-20 md:w-24 shrink-0">
                <Image
                  src={cloudinary(album.cover, { width: 200 })}
                  alt=""
                  width={w}
                  height={h}
                  sizes="96px"
                  loading="lazy"
                  className="block h-14 md:h-16 w-auto max-w-full object-contain object-left"
                  style={{ aspectRatio: `auto ${w} / ${h}` }}
                />
                </span>
                <span
                  className={`${displayFace(album.title)} min-w-0 flex-1 text-2xl md:text-4xl font-normal tracking-tight text-ink transition-[color,transform] duration-300 group-hover:text-primary lg:group-data-[active]:text-primary lg:group-data-[active]:translate-x-1`}
                >
                  {album.title}
                </span>
                <span className="label-ko tabular-nums text-slate">{album.years}</span>
              </Link>
            </Reveal>
          );
        })}
      </ol>
    </div>
  );
}
