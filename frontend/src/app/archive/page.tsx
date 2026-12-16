import type { Metadata } from 'next';
import Link from 'next/link';
import { getAlbumsWithCounts, getAllPhotos } from '@/lib/supabase';
import { albumFacts } from '@/lib/layout-photos';
import { publicIdFromUrl } from '@/lib/cloudinary';
import Reveal from '@/components/motion/Reveal';
import ArchiveGrid from '@/components/archive/ArchiveGrid';
import { buildFallback } from '@/lib/build-phase';
import { sectionTitle, shareCard } from '@/lib/share-card';

const TITLE = 'Archive';
const DESCRIPTION = 'phorage의 사진 아카이브. 다녀온 곳마다 앨범을 하나씩 만들어 모았습니다.';

// openGraph·twitter는 얕은 병합이라 shareCard로 카드를 다시 적는다 — 비우면 og:image가 빠진다.
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/archive' },
  ...shareCard({ title: sectionTitle(TITLE), description: DESCRIPTION, path: '/archive' }),
};

// revalidateArchive()가 무효화한다. 300초는 그 신호를 놓쳤을 때의 안전망.
export const revalidate = 300;

export default async function Archive() {
  // 빌드 중에만 실패를 빈 목록으로 — 실행 중엔 던져 ISR이 마지막 성공 페이지를 유지한다.
  const [albumsWithCount, allPhotos] = await Promise.all([
    getAlbumsWithCounts().catch(buildFallback([])),
    getAllPhotos().catch(buildFallback([])),
  ]);

  // 빈 앨범은 조회가 아니라 여기서 거른다 — 관리 화면은 빈 앨범도 봐야 한다.
  const albums = albumsWithCount.filter(a => a.photo_count > 0);

  // 표지 비율로 칸을 먼저 잡는다 — 사진이 늦게 와도 아래 전시실이 밀리지 않는다.
  const sizeById = new Map(
    allPhotos
      .filter(photo => photo.width && photo.height)
      .map(photo => [publicIdFromUrl(photo.src), { width: photo.width!, height: photo.height! }] as const),
  );
  const byAlbum = Map.groupBy(allPhotos, photo => photo.album_slug);
  const albumCards = albums.map(album => {
    const size = sizeById.get(publicIdFromUrl(album.cover));
    return {
      slug: album.slug,
      cover: album.cover,
      title: album.title,
      photo_count: album.photo_count,
      years: albumFacts(byAlbum.get(album.slug) ?? []).years,
      width: size?.width ?? null,
      height: size?.height ?? null,
    };
  });

  return (
    <main className="px-5 sm:px-6 md:px-10 pt-14 md:pt-24 pb-20 md:pb-28 min-h-screen bg-canvas text-ink-body">

      <Reveal className="max-w-[1400px] mx-auto mb-16 md:mb-28 text-center" y={16}>
        <header>
          <h1 className="font-display-ko text-3xl sm:text-4xl md:text-5xl font-normal tracking-tight leading-[1.15] text-ink">
            다녀온 곳마다,<br className="hidden sm:block" /> 앨범 하나씩.
          </h1>
        </header>
      </Reveal>

      {albums.length > 0 ? (
        <ArchiveGrid albums={albumCards} />
      ) : (
        <p className="max-w-[1400px] mx-auto text-center text-sm text-muted-foreground py-20 border border-dashed border-hairline rounded-lg">
          아직 공개된 앨범이 없습니다.
        </p>
      )}

      {/* 전시를 다 본 뒤의 다른 길. 찾기 도구는 전시장 밖(`/archive/all`)에 둔다. */}
      {allPhotos.length > 0 && (
        <nav
          aria-label="다른 방법으로 보기"
          className="max-w-[1400px] mx-auto mt-10 md:mt-16 pt-6 border-t border-ink/15 flex flex-wrap justify-center gap-x-10 gap-y-3 text-[15px]"
        >
          <Link href="/archive/timeline" className="link-underline text-ink">찍은 날짜순으로 보기</Link>
          <Link href="/archive/all" className="link-underline text-ink">연도·장소·카메라로 찾기</Link>
        </nav>
      )}
    </main>
  );
}
