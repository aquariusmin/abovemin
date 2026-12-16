"use client";

import { useEffect, useState } from 'react';
import { cloudinary } from '@/lib/cloudinary';
import { adminFetch, errorMessage } from '@/lib/admin/client';
import { contentIssueCount, maintenanceIssueCount, type DataCheckReport } from '@/lib/admin/data-checks';
import { useAdminNav } from './AdminApp';
import { EmptyLine, LoadingLine, MigrationNotice, SectionHeader } from './AdminUi';
import { BTN_SM, CHIP_KO, ORDER_STATUS_LABEL, PANEL_CLASS, SUBHEAD_CLASS } from './adminStyles';
import { IssueRow } from './IssueRows';
import { useRetryAfterRelogin } from './SessionRetry';

/** 탭이 다시 보일 때마다 새로 읽는다 — 다른 탭에서 고친 것이 점검 목록에 반영돼야 한다. */

interface OverviewData {
  counts: {
    albums: number;
    unpublishedAlbums: number;
    photos: number;
    hiddenPhotos: number;
    products: number;
    productsInStock: number;
    ordersByStatus: Record<string, number>;
  };
  recent: Array<{
    id: number;
    src: string;
    title: string | null;
    album_slug: string;
    album_title: string;
    hidden: boolean;
  }>;
  report: DataCheckReport;
  migrationPending: boolean;
  extrasMigrationPending?: boolean;
  privacyMigrationPending?: boolean;
}

const COVER_PROBLEM: Record<string, string> = {
  missing: '커버가 없습니다',
  not_own: '커버가 이 앨범의 사진이 아닙니다',
  duplicate: '다른 앨범과 같은 커버를 씁니다',
};

export default function OverviewTab({ active }: { active: boolean }) {
  const { go } = useAdminNav();
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 불러오기는 effect 안에만 둔다 — 늦게 온 응답이 새 응답을 덮지 않게 취소 플래그를 건다.
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    (async () => {
      try {
        const next = await adminFetch<OverviewData>('/api/admin/overview');
        if (cancelled) return;
        setData(next);
        setError(null);
      } catch (e) {
        if (!cancelled) setError(errorMessage(e, '개요를 불러오지 못했습니다.'));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [active, reloadKey]);

  useRetryAfterRelogin(error !== null && !data, () => setReloadKey(k => k + 1));

  if (!data) {
    return error ? <p role="alert" className="py-8 text-center text-sm text-brick">{error}</p> : <LoadingLine />;
  }

  const { counts, recent, report } = data;
  const issues = contentIssueCount(report);
  const maintenance = maintenanceIssueCount(report);
  const by = counts.ordersByStatus;
  const todo = (by.pending ?? 0) + (by.confirmed ?? 0);

  return (
    <div className="space-y-6">
      {data.migrationPending && <MigrationNotice feature="숨김·공개 설정과 최근 추가 순서" />}

      {/* 숫자 네 개. 누르면 그 탭으로. */}
      <section aria-label="한눈에" className={`${PANEL_CLASS} grid grid-cols-2 divide-border md:grid-cols-4 md:divide-x [&>*:nth-child(-n+2)]:border-b [&>*:nth-child(-n+2)]:border-border md:[&>*]:border-b-0`}>
        <Stat label="처리할 주문" value={todo} tone={todo > 0 ? 'alert' : undefined} onClick={() => go('orders')} />
        <Stat label="사진" value={counts.photos} note={counts.hiddenPhotos > 0 ? `숨김 ${counts.hiddenPhotos}` : undefined} onClick={() => go('archive')} />
        <Stat label="앨범" value={counts.albums} note={counts.unpublishedAlbums > 0 ? `비공개 ${counts.unpublishedAlbums}` : undefined} onClick={() => go('albums')} />
        <Stat label="판매 중" value={counts.productsInStock} note={`상품 ${counts.products}`} onClick={() => go('shop')} />
      </section>

      {/* 주문 흐름: 입금 대기 → 준비 중 → 배송 중 → 완료, 취소는 따로. */}
      <section aria-labelledby="overview-orders" className="space-y-2">
        <h2 id="overview-orders" className={SUBHEAD_CLASS}>주문</h2>
        <div className="flex flex-wrap gap-2">
          {(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const).map(status => (
            <button
              key={status}
              type="button"
              onClick={() => go('orders', { status })}
              className={`inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-[13px] transition-colors hover:border-forest/40 ${
                (by[status] ?? 0) > 0 && (status === 'pending' || status === 'confirmed') ? 'text-ink' : 'text-slate'
              }`}
            >
              {ORDER_STATUS_LABEL[status]}
              <span className={`tabular-nums ${(by[status] ?? 0) > 0 && status === 'pending' ? 'font-semibold text-brick' : 'text-muted-foreground'}`}>
                {by[status] ?? 0}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className={`${PANEL_CLASS} space-y-4 p-5 md:p-6`}>
        <SectionHeader
          title={issues === 0 ? '고칠 곳 없음' : `고칠 곳 ${issues}건`}
          description="공개 화면에 드러나는 빈칸과 어긋난 표기입니다."
          actions={
            <>
              {maintenance > 0 && (
                <button type="button" onClick={() => go('tools')} className={`btn-ghost ${BTN_SM} text-slate`}>
                  사진 점검 {maintenance}건 · 도구
                </button>
              )}
              <button type="button" onClick={() => setReloadKey(k => k + 1)} className={`btn-outline ${BTN_SM}`}>다시 점검</button>
            </>
          }
        />
        {issues === 0 ? (
          <EmptyLine>제목·장소·커버·가격 모두 채워져 있습니다.</EmptyLine>
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {report.placeholderTitles.map(item => (
              <IssueRow key={`t-${item.slug}`} kind="제목 없음" onFix={() => go('archive', { album: item.slug, filter: 'untitled' })}>
                <strong className="font-medium text-ink">{item.title}</strong> — 제목이 빈 사진 {item.count}장
              </IssueRow>
            ))}
            {report.placeholderLocations.map(item => (
              <IssueRow key={`l-${item.slug}`} kind="장소 없음" onFix={() => go('archive', { album: item.slug, filter: 'nolocation' })}>
                <strong className="font-medium text-ink">{item.title}</strong> — 장소가 빈 사진 {item.count}장
              </IssueRow>
            ))}
            {report.locationVariants.map(group => {
              const [main, ...others] = group.variants;
              return (
                <IssueRow
                  key={`v-${group.key}`}
                  kind="장소 표기"
                  fixLabel="이름 바꾸기"
                  onFix={() => go('tools', { rename: others[others.length - 1].value, to: main.value })}
                >
                  {group.variants.map((variant, i) => (
                    <span key={variant.value}>
                      {i > 0 && ' · '}
                      <span className="font-medium text-ink">&ldquo;{variant.value}&rdquo;</span>
                      <span className="tabular-nums text-muted-foreground">&nbsp;{variant.count}</span>
                    </span>
                  ))}
                </IssueRow>
              );
            })}
            {report.coverIssues.map(item => (
              <IssueRow key={`c-${item.slug}`} kind="커버" onFix={() => go('albums', { album: item.slug })}>
                <strong className="font-medium text-ink">{item.title}</strong> — {COVER_PROBLEM[item.problem]}
                {item.sharedWith && ` (${item.sharedWith.join(', ')})`}
              </IssueRow>
            ))}
            {report.emptyAlbums.map(item => (
              <IssueRow key={`e-${item.slug}`} kind="빈 앨범" onFix={() => go('albums', { album: item.slug })}>
                <strong className="font-medium text-ink">{item.title}</strong> — 사진이 없습니다
              </IssueRow>
            ))}
            {report.unpricedProducts.map(item => (
              <IssueRow key={`p-${item.id}`} kind="가격" onFix={() => go('shop', { product: String(item.id) })}>
                <strong className="font-medium text-ink">{item.name}</strong> — 판매 중인데 0원입니다
              </IssueRow>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="overview-recent">
        <div className="flex items-center justify-between gap-3">
          <h2 id="overview-recent" className={SUBHEAD_CLASS}>최근 올린 사진</h2>
          <button type="button" onClick={() => go('archive')} className="link-underline text-[13px] text-slate">
            사진 전체
          </button>
        </div>
        {recent.length === 0 ? (
          <EmptyLine>아직 사진이 없습니다.</EmptyLine>
        ) : (
          <ul className="grid grid-cols-4 gap-2 md:grid-cols-8">
            {recent.slice(0, 8).map(photo => (
              <li key={photo.id}>
                <button
                  type="button"
                  onClick={() => go('archive', { album: photo.album_slug })}
                  title={`${photo.title || '제목 없음'} · ${photo.album_title}`}
                  className="group block w-full focus-visible:outline-none"
                >
                  <span className="relative block aspect-square overflow-hidden rounded-md bg-surface ring-ring/50 group-focus-visible:ring-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cloudinary(photo.src, { width: 240 })}
                      alt={photo.title || '제목 없음'}
                      loading="lazy"
                      className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${photo.hidden ? 'opacity-40' : ''}`}
                    />
                    {photo.hidden && <span className={`badge-solid absolute left-1.5 top-1.5 ${CHIP_KO}`}>숨김</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  note,
  tone,
  onClick,
}: {
  label: string;
  value: number;
  note?: string;
  tone?: 'alert';
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="p-4 text-left transition-colors hover:bg-muted/50 md:p-5">
      <span className="block text-[13px] text-muted-foreground">{label}</span>
      <span className={`mt-1 block text-2xl font-semibold tracking-tight tabular-nums md:text-[28px] ${tone === 'alert' ? 'text-brick' : 'text-ink'}`}>
        {value.toLocaleString()}
      </span>
      <span className="mt-0.5 block h-4 text-[12px] text-muted-foreground">{note}</span>
    </button>
  );
}
