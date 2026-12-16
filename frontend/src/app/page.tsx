import { getAlbumsWithCounts, getAllPhotos, getSiteSettings } from '@/lib/supabase';
import { cloudinaryAspect, DEFAULT_ASPECT, publicIdFromUrl } from '@/lib/cloudinary';
import HomeContent from '@/components/home/HomeContent';
import { isWinterDecor } from '@/lib/season';
import { albumFacts } from '@/lib/layout-photos';
import { pickHourPhoto } from '@/lib/hero-hour';
import { photoPagePath } from '@/lib/photo-share';
import { cleanCaptionField, joinCaption, photoLabel } from '@/lib/caption';

/** "21:34". `taken_at`은 벽시계 시각을 UTC 자리에 둔 값이다. */
function takenClock(takenAt: string | null | undefined): string | null {
  if (!takenAt) return null;
  const d = new Date(takenAt);
  if (Number.isNaN(d.getTime())) return null;
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}
import { buildFallback } from '@/lib/build-phase';
import type { Metadata } from 'next';
import JsonLd from '@/components/JsonLd';
import { SITE_URL } from '@/lib/site';

// Title and description come from the root layout; only the canonical is
// missing there, because `metadataBase` alone does not emit one.
export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

// 관리 화면 설정(대표 사진·제목) 때문에 60초. 앨범 목록도 여기 실리므로 업로드·삭제
// 때는 `revalidateArchive()`가 이 경로도 같이 무효화한다.
export const revalidate = 60;

const DEFAULT_HERO_IMAGE =
  process.env.NEXT_PUBLIC_DEFAULT_HERO_IMAGE ||
  // 관리 화면의 `hero_image`가 비었을 때만 쓰인다. 예전 값은 Cloudinary에서
  // 지워진 자산이라 404였다 — 바꿀 때는 주소가 실제로 열리는지 확인한다.
  'https://res.cloudinary.com/dmljaqqzc/image/upload/v1783768515/IMG_6969_xmbefy.jpg';

export default async function Home() {
  // 조회 실패는 빌드 중에만 빈 값으로 그린다(`buildFallback`). 실행 중에
  // 삼키면 소품·사진 섹션이 빠지거나 기본 히어로로 돌아간 홈이 60초 동안
  // 캐시에서 나간다 — 던지면 마지막으로 성공한 홈이 계속 나간다.
  const [settings, photos, albums] = await Promise.all([
    getSiteSettings().catch(buildFallback<Record<string, string>>({})),
    getAllPhotos().catch(buildFallback([])),
    getAlbumsWithCounts().catch(buildFallback([])),
  ]);

  // 홈은 사진을 늘어놓지 않는다. 앨범 목록만 둔다.
  // 앨범별 연도 범위는 사진에서 센다 — 빈 앨범은 공개된 것이 아니므로 뺀다.
  const byAlbum = Map.groupBy(photos, p => p.album_slug);
  // 표지 비율로 미리보기 칸을 먼저 잡는다(자르지 않는다).
  const sizeById = new Map(
    photos
      .filter(p => p.width && p.height)
      .map(p => [publicIdFromUrl(p.src), { width: p.width!, height: p.height! }] as const),
  );
  const albumList = albums
    .filter(a => (byAlbum.get(a.slug)?.length ?? 0) > 0)
    .map(a => ({
      slug: a.slug,
      title: a.title,
      years: albumFacts(byAlbum.get(a.slug) ?? []).years,
      cover: a.cover,
      width: sizeById.get(publicIdFromUrl(a.cover))?.width ?? null,
      height: sizeById.get(publicIdFromUrl(a.cover))?.height ?? null,
    }));
  const span = albumFacts(photos).years;

  // 'hour'면 지금 서울 시각에 찍은 사진을 건다. 맞는 사진이 없으면 고른 사진으로 돌아간다.
  // 시가 바뀐 뒤 첫 방문 한 번은 지난 시의 사진을 볼 수 있다(revalidate 60초, ISR).
  const hourPhoto = settings['hero_mode'] === 'hour' ? pickHourPhoto(photos, new Date()) : null;
  const heroImage = hourPhoto?.src || settings['hero_image'] || DEFAULT_HERO_IMAGE;
  const heroTitle = settings['hero_title'] || 'Collecting the Winter Light';
  const heroPhoto = hourPhoto
    ? {
        id: hourPhoto.id,
        href: photoPagePath(hourPhoto),
        alt: photoLabel(hourPhoto),
        caption: joinCaption(
          [cleanCaptionField(hourPhoto.location), takenClock(hourPhoto.taken_at)].filter((v): v is string => Boolean(v)),
        ),
      }
    : null;

  // The hero frame is built from the photograph's own proportions, so it never
  // crops it and never has filler space left over. Read here rather than in the
  // client component: it is one cached server request, and shipping the ratio
  // with the HTML means the frame is reserved before the image loads.
  const heroAspect =
    hourPhoto?.width && hourPhoto.height
      ? hourPhoto.width / hourPhoto.height
      : ((await cloudinaryAspect(heroImage)) ?? DEFAULT_ASPECT);

  return (
    <>
    {/* 검색 결과의 사이트 이름(Google은 홈의 WebSite.name을 쓴다). */}
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'phorage',
        alternateName: ['abovemin', 'abovemin.com'],
        url: `${SITE_URL}/`,
        inLanguage: 'ko-KR',
      }}
    />
    <HomeContent
      winter={isWinterDecor()}
      heroImage={heroImage}
      heroAspect={heroAspect}
      heroPhoto={heroPhoto}
      title={heroTitle}
      span={span}
      albums={albumList}
    />
    </>
  );
}
