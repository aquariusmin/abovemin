import type { Metadata } from 'next';
import { getAllPhotos, getPlaces } from '@/lib/supabase';
import { buildMapPlaces } from '@/lib/places';
import { buildFallback } from '@/lib/build-phase';
import BackLink from '@/components/BackLink';
import Reveal from '@/components/motion/Reveal';
import PhotoFilter from '@/components/archive/PhotoFilter';
import { sectionTitle, shareCard } from '@/lib/share-card';

const TITLE = '모든 사진';
const DESCRIPTION = 'phorage 아카이브의 사진을 앨범과 상관없이 연도·장소·카메라로 찾습니다.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/archive/all' },
  ...shareCard({ title: sectionTitle(TITLE), description: DESCRIPTION, path: '/archive/all' }),
};

// revalidateArchive()가 무효화한다. 300초는 그 신호를 놓쳤을 때의 안전망.
export const revalidate = 300;

/** 찾기 도구. 예전 `/archive` 아래쪽 "전체에서 찾기"를 전시실 밖으로 옮긴 것. */
export default async function AllPhotosPage() {
  // 빌드 중에만 실패를 빈 목록으로 — 실행 중엔 던져 ISR이 마지막 성공 페이지를 유지한다.
  const [photos, places] = await Promise.all([
    getAllPhotos().catch(buildFallback([])),
    getPlaces().catch(() => []),
  ]);

  return (
    <main className="px-5 sm:px-6 md:px-10 pt-14 md:pt-24 pb-16 md:pb-28 min-h-screen bg-canvas text-ink-body">
      <Reveal className="max-w-[1400px] mx-auto mb-8 md:mb-10" y={16}>
        <header className="space-y-6">
          <BackLink href="/archive">아카이브</BackLink>
          <h1 className="font-display-ko text-3xl sm:text-4xl md:text-5xl font-normal tracking-tight leading-[1.1] text-ink">
            모든 사진
          </h1>
        </header>
      </Reveal>

      {photos.length > 0 ? (
        <PhotoFilter photos={photos} mapPlaces={buildMapPlaces(photos, places)} />
      ) : (
        <p className="max-w-[1400px] mx-auto text-center text-sm text-muted-foreground py-20 border border-dashed border-hairline rounded-lg">
          아직 공개된 사진이 없습니다.
        </p>
      )}
    </main>
  );
}
