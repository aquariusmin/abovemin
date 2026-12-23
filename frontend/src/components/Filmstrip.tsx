"use client";

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { useReducedMotion } from 'framer-motion';
import { cloudinary } from '@/lib/cloudinary';
import { photoLabel } from '@/lib/caption';
import { photoRatio } from '@/lib/layout-photos';

interface FilmPhoto {
  id: number;
  src: string;
  title: string;
  location: string;
  year: number;
  width?: number | null;
  height?: number | null;
}

/** 라이트박스 아래의 작은 사진 띠. 지금 사진이 늘 가운데 온다. 낮은 화면(가로로 든 휴대폰)에서는 숨긴다. */
export default function Filmstrip({
  photos,
  currentIndex,
  onSelect,
}: {
  photos: FilmPhoto[];
  currentIndex: number;
  onSelect: (index: number) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const placed = useRef(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = strip.current;
    const current = el?.children[currentIndex] as HTMLElement | undefined;
    if (!el || !current) return;
    // `scrollIntoView`는 뒤 페이지까지 움직일 수 있어 띠만 직접 굴린다.
    el.scrollTo({
      left: current.offsetLeft - (el.clientWidth - current.offsetWidth) / 2,
      behavior: placed.current && !reduce ? 'smooth' : 'instant',
    });
    placed.current = true;
  }, [currentIndex, reduce]);

  return (
    <div
      ref={strip}
      data-filmstrip
      role="group"
      aria-label="이 앨범의 사진"
      // `touch-pan-x`: 다이얼로그의 `touch-none`을 이 띠에서만 푼다.
      className="relative flex touch-pan-x gap-1 overflow-x-auto px-[50%] pt-1.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [@media(max-height:500px)]:hidden"
    >
      {photos.map((photo, i) => {
        const current = i === currentIndex;
        return (
          <button
            key={photo.id}
            type="button"
            onClick={() => onSelect(i)}
            aria-label={photoLabel(photo)}
            aria-current={current ? 'true' : undefined}
            // 탭으로는 지금 사진만 거친다 — 나머지는 방향키로 넘긴다.
            tabIndex={current ? 0 : -1}
            style={{ aspectRatio: photoRatio(photo) }}
            className="relative h-11 shrink-0 bg-white/10 opacity-40 transition-opacity hover:opacity-80 focus-visible:opacity-100 aria-[current]:opacity-100 aria-[current]:outline-2 aria-[current]:outline-offset-1 aria-[current]:outline-cream md:h-14"
          >
            <Image
              src={cloudinary(photo.src, { watermark: true, width: 480 })}
              alt=""
              fill
              sizes="96px"
              loading="lazy"
              draggable={false}
            />
          </button>
        );
      })}
    </div>
  );
}
