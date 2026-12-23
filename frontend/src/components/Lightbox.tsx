"use client";

import { useEffect, useCallback, useLayoutEffect, useRef, useState } from 'react';
import Image, { getImageProps } from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { cloudinary } from '@/lib/cloudinary';
import { exifParts, joinCaption, photoCaption, photoLabel } from '@/lib/caption';
import { photoShareUrl, printInquiryMailto } from '@/lib/photo-share';
import { copyToClipboard } from '@/lib/clipboard';
import { CONTACT_EMAIL, SITE_URL } from '@/lib/site';
import { displayFace } from '@/lib/typography';
import Filmstrip from './Filmstrip';

const EASE = [0.22, 1, 0.36, 1] as const;

const CONTROL =
  'flex h-11 w-11 items-center justify-center rounded-full text-white/80 ' +
  'hover:text-white hover:bg-white/10 ' +
  'transition-colors z-20 text-3xl font-sans leading-none';

// 세로 휴대폰에서는 캡션 양옆, 그 밖에는 사진 양옆.
const ARROW =
  'top-1/2 -translate-y-1/2 [@media(max-width:767px)_and_(min-height:501px)]:top-auto ' +
  '[@media(max-width:767px)_and_(min-height:501px)]:bottom-[92px] [@media(max-width:767px)_and_(min-height:501px)]:translate-y-0';

interface Photo {
  id: number;
  src: string;
  title: string;
  location: string;
  year: number;
  album_slug?: string;
  width?: number | null;
  height?: number | null;
  taken_at?: string | null;
  camera?: string | null;
  focal_length?: string | null;
  aperture?: string | null;
  shutter?: string | null;
  iso?: number | null;
}

interface LightboxProps {
  photos: Photo[];
  currentIndex: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSelect: (index: number) => void;
}

function lightboxSrc(photo: Photo): string {
  return cloudinary(photo.src, { watermark: true, width: 2400 });
}

/** 위아래 띠(제목·필름스트립)를 뺀 높이에서 나온 `sizes`. 저장된 크기로만 계산해 미리 받은 이웃과 맞춘다. */
function lightboxSizes(photo: Photo, learnedRatio?: number): string {
  if (!photo.width || !photo.height) return '100vw';
  const stored = photo.width / photo.height;
  const ratio = learnedRatio && learnedRatio > stored * 1.01 ? learnedRatio : stored;
  return `min(100vw, calc((100vh - 170px) * ${ratio.toFixed(4)}))`;
}

export default function Lightbox({ photos, currentIndex, onClose, onPrev, onNext, onSelect }: LightboxProps) {
  const photo = photos[currentIndex];
  const caption = photoCaption(photo);
  const label = photoLabel(photo);
  const exif = exifParts(photo);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reduce = useReducedMotion();

  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current);
  }, []);

  const copyLink = useCallback(async () => {
    const url = photoShareUrl(photo, window.location.origin, window.location.href);
    const ok = await copyToClipboard(url);
    setCopyState(ok ? 'copied' : 'failed');
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyState('idle'), 2000);
  }, [photo]);

  const inquiryHref = printInquiryMailto(
    CONTACT_EMAIL,
    photo,
    typeof window === 'undefined'
      ? photoShareUrl(photo, SITE_URL, SITE_URL)
      : photoShareUrl(photo, window.location.origin, window.location.href),
  );

  // Keyed by photo id: one <img> is reused across the album, so a single value mis-sizes on Next/Prev.
  const [ratios, setRatios] = useState<Record<number, number>>({});
  // 저장된 크기는 비율만 쓴다(원본이 1500px 안팎). 실제로 읽은 비율이 오면 그쪽이 이긴다.
  const storedRatio = photo.width && photo.height ? photo.width / photo.height : undefined;
  const ratio = ratios[photo.id] ?? storedRatio;

  const [loadedId, setLoadedId] = useState<number | null>(null);

  const rememberRatio = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight, dataset } = e.currentTarget;
    if (!naturalWidth || !naturalHeight) return;
    // `onLoad` also fires for placeholder passes; pin to the id the element is actually showing.
    const id = Number(dataset.photoId);
    if (!Number.isFinite(id)) return;
    setRatios(prev => (prev[id] ? prev : { ...prev, [id]: naturalWidth / naturalHeight }));
    setLoadedId(id);
  }, []);

  // 이웃은 지금 사진이 다 온 뒤에 같은 srcset·sizes로 받는다(대역폭 경쟁 방지). 데이터 절약 모드는 제외.
  const preloaded = useRef(new Set<number>());
  const prevPhoto = photos[(currentIndex - 1 + photos.length) % photos.length];
  const nextPhoto = photos[(currentIndex + 1) % photos.length];
  useEffect(() => {
    if (loadedId !== photo.id) return;
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData) return;
    for (const neighbour of [nextPhoto, prevPhoto]) {
      if (neighbour.id === photo.id || preloaded.current.has(neighbour.id)) continue;
      preloaded.current.add(neighbour.id);
      const { props } = getImageProps({
        src: lightboxSrc(neighbour),
        alt: '',
        width: 0,
        height: 0,
        sizes: lightboxSizes(neighbour, ratios[neighbour.id]),
      });
      const image = new window.Image();
      image.fetchPriority = 'low';
      image.decoding = 'async';
      // `sizes` → `srcset` → `src` 순서. 뒤집으면 `src`만 보고 한 번 더 받는다.
      if (props.sizes) image.sizes = props.sizes;
      if (props.srcSet) image.srcset = props.srcSet;
      image.src = props.src;
    }
  }, [loadedId, photo.id, nextPhoto, prevPhoto, ratios]);

  // `useLayoutEffect`: 노드가 빠지기 전에 `close()`해야 연 타일로 포커스가 돌아간다.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  // 닫기 요청(`cancel`)은 막고 `onClose`로 넘긴다 — 닫기는 URL이 정한다. 곧장 온 `close`도 한 번만.
  const closing = useRef(false);
  const requestClose = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    onClose();
  }, [onClose]);
  const onCancel = useCallback((e: React.SyntheticEvent<HTMLDialogElement>) => {
    e.preventDefault();
    requestClose();
  }, [requestClose]);

  // Safari가 `dialog:modal` 스크롤 잠금을 아직 따르지 않아 휠만 직접 막는다(React onWheel은 passive).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const stop = (e: WheelEvent) => {
      e.preventDefault();
      // 필름스트립 위에서는 휠을 가로 스크롤로 바꾼다.
      const strip = (e.target as HTMLElement).closest('[data-filmstrip]');
      if (strip) strip.scrollLeft += e.deltaX + e.deltaY;
    };
    dialog.addEventListener('wheel', stop, { passive: false });
    return () => dialog.removeEventListener('wheel', stop);
  }, []);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') { onPrev(); return; }
    if (e.key === 'ArrowRight') { onNext(); return; }
  }, [onPrev, onNext]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // The dialog owns the gesture (<img> has pointer-events: none); no onClick close, a drag ends in a click.
  const press = useRef<{
    x: number;
    y: number;
    lastX: number;
    lastY: number;
    onPhoto: boolean;
  } | null>(null);
  const mediaRef = useRef<HTMLDivElement>(null);

  /** Past this many px a horizontal drag is a swipe, not a sloppy tap. */
  const SWIPE_PX = 45;

  /** Shared by pointerup and pointercancel: a swipe often ends in a cancel with zeroed coordinates. */
  const finishPress = useCallback(
    (dx: number, dy: number, onPhoto: boolean, cancelled: boolean) => {
      if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx < 0) onNext();
        else onPrev();
        return;
      }
      if (cancelled) return;
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && !onPhoto) requestClose();
    },
    [requestClose, onNext, onPrev],
  );

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, a, [data-filmstrip]')) {
      press.current = null;
      return;
    }
    press.current = {
      x: e.clientX,
      y: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      // 캡션을 눌러도 닫히지 않는다.
      onPhoto: !!mediaRef.current?.contains(e.target as Node) || !!(e.target as HTMLElement).closest('[data-caption]'),
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!press.current) return;
    press.current.lastX = e.clientX;
    press.current.lastY = e.clientY;
  }, []);

  const onPointerUp = useCallback(
    (e: React.PointerEvent) => {
      const start = press.current;
      press.current = null;
      if (!start) return;
      finishPress(e.clientX - start.x, e.clientY - start.y, start.onPhoto, false);
    },
    [finishPress],
  );

  const onPointerCancel = useCallback(() => {
    const start = press.current;
    press.current = null;
    if (!start) return;
    finishPress(start.lastX - start.x, start.lastY - start.y, start.onPhoto, true);
  }, [finishPress]);

  return (
    <motion.dialog
      ref={dialogRef}
      // `touch-none`: nothing scrolls here and vertical pans chained to the page. `open:grid` keeps closed hidden.
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 p-0 bg-forest-black backdrop:bg-transparent open:grid grid-cols-[minmax(0,1fr)] grid-rows-[60px_minmax(0,1fr)_auto_auto] touch-none select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onCancel={onCancel}
      onClose={requestClose}
      aria-label={label}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: EASE }}
    >
      {/* First in the dialog, so `showModal()` puts focus here on open. */}
      <button
        type="button"
        onClick={requestClose}
        className={`absolute top-2 right-2 md:right-4 ${CONTROL}`}
        aria-label="닫기"
      >
        &times;
      </button>

      {/* The label changes to the result, and the live region says it aloud. */}
      <button
        type="button"
        onClick={copyLink}
        className="absolute top-2 left-2 md:left-4 z-20 inline-flex h-11 items-center gap-2 rounded-full px-4
                   text-sm font-medium text-cream/85 hover:text-cream hover:bg-white/10 transition-colors"
      >
        <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5">
          {copyState === 'copied' ? (
            <path d="M3 8.5 6.5 12 13 4.5" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <path d="M6.5 9.5a3 3 0 0 0 4.2 0l2-2a3 3 0 0 0-4.2-4.2l-.6.6M9.5 6.5a3 3 0 0 0-4.2 0l-2 2a3 3 0 0 0 4.2 4.2l.6-.6" strokeLinecap="round" strokeLinejoin="round" />
          )}
        </svg>
        {copyState === 'copied' ? '복사됨' : copyState === 'failed' ? '복사하지 못했어요' : '링크 복사'}
      </button>
      <span aria-live="polite" className="sr-only">
        {copyState === 'copied' ? '사진 링크를 복사했습니다.' : copyState === 'failed' ? '링크를 복사하지 못했습니다. 주소창의 주소를 사용해 주세요.' : ''}
      </span>

      <button
        onClick={onPrev}
        className={`absolute left-2 md:left-5 ${ARROW} ${CONTROL}`}
        aria-label="이전 사진"
      >
        &lsaquo;
      </button>

      <p className="flex items-center justify-center font-mono text-[13px] tabular-nums text-white/70">
        {currentIndex + 1} / {photos.length}
      </p>

      {/* 크기 컨테이너: 사진은 띠를 뺀 자리(100cqw × 100cqh)에 맞춘다. 사진 위에는 아무것도 얹지 않는다. */}
      <div className="flex min-h-0 items-center justify-center md:mx-[88px] [container-type:size]">
      {/* Wrapper shrinks to the photo: the pointer handler uses it to tell photo from backdrop. */}
      <motion.div
        ref={mediaRef}
        className="relative flex max-h-[100cqh] max-w-[100cqw]"
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.28, ease: EASE }}
      >
        <Image
          src={lightboxSrc(photo)}
          alt={label}
          width={0}
          height={0}
          sizes={lightboxSizes(photo, ratios[photo.id])}
          data-photo-id={photo.id}
          onLoad={rememberRatio}
          // Width is min(100cqw, 100cqh × ratio) so both axes match the picture; `aspect-auto` stops 0/0.
          className="aspect-auto object-contain max-w-[100cqw] max-h-[100cqh]"
          style={
            ratio
              ? { width: `min(100cqw, calc(100cqh * ${ratio}))`, height: 'auto' }
              : { width: 'auto', height: 'auto' }
          }
          // Not `priority`: this mounts on click, so eager + high fetchPriority instead.
          loading="eager"
          fetchPriority="high"
          draggable={false}
        />
      </motion.div>
      </div>

      <div
        data-caption
        className="flex flex-col items-center gap-1 px-16 pt-4 pb-3 text-center md:grid md:grid-cols-[1fr_auto_1fr] md:gap-6 md:px-7"
      >
        <div className="md:text-left">
          {caption.title && (
            <p className={`text-white text-[17px] leading-snug ${displayFace(caption.title)} font-medium tracking-tight`}>{caption.title}</p>
          )}
          {caption.meta.length > 0 && <p className="label-ko text-white/70">{joinCaption(caption.meta)}</p>}
        </div>
        <p className="font-mono text-xs leading-normal tracking-normal text-white/60 [@media(max-height:500px)]:hidden">
          {joinCaption(exif)}
        </p>
        <a
          href={inquiryHref}
          className="py-1 text-[13px] text-cream/80 underline decoration-cream/35 underline-offset-4 transition-colors hover:text-cream hover:decoration-moss md:justify-self-end"
        >
          이 사진 프린트 문의
        </a>
      </div>

      {photos.length > 1 && <Filmstrip photos={photos} currentIndex={currentIndex} onSelect={onSelect} />}

      <button
        onClick={onNext}
        className={`absolute right-2 md:right-5 ${ARROW} ${CONTROL}`}
        aria-label="다음 사진"
      >
        &rsaquo;
      </button>
    </motion.dialog>
  );
}
