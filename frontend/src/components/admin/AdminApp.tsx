"use client";

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { UNAUTHORIZED_EVENT } from '@/lib/admin/client';
import { tabKeyTarget } from '@/lib/admin/tab-keys';
import AdminLogin, { SessionExpiredDialog } from './AdminLogin';
import { useConfirm } from './AdminUi';
import { SessionEpochContext } from './SessionRetry';
import { DISCARD_CONFIRM, UnsavedGuardProvider, useUnsavedRegistry } from './UnsavedGuard';
import OverviewTab from './OverviewTab';
import ArchiveTab from './ArchiveTab';
import AlbumsTab from './AlbumsTab';
import ShopTab from './ShopTab';
import OrdersTab from './OrdersTab';
import SettingsTab from './SettingsTab';
import NotesTab from './NotesTab';
import ToolsTab from './ToolsTab';

export const ADMIN_TABS = [
  { id: 'overview', label: '개요' },
  { id: 'archive', label: '사진' },
  { id: 'albums', label: '앨범' },
  { id: 'shop', label: '샵' },
  { id: 'orders', label: '주문' },
  { id: 'notes', label: '노트' },
  { id: 'settings', label: '설정' },
  // 평소엔 안 쓰는 정리·보정 도구. 사이드바 아래쪽에 따로 둔다.
  { id: 'tools', label: '도구' },
] as const;

/** 이 탭부터 사이드바 아래 묶음(설정·도구). */
const SECONDARY_FROM: AdminTab = 'settings';

export type AdminTab = (typeof ADMIN_TABS)[number]['id'];

function isTab(value: string | null): value is AdminTab {
  return ADMIN_TABS.some(tab => tab.id === value);
}

interface AdminNav {
  tab: AdminTab;
  params: URLSearchParams;
  go: (tab: AdminTab, extra?: Record<string, string>, options?: { replace?: boolean }) => void;
}

const AdminNavContext = createContext<AdminNav | null>(null);

export function useAdminNav(): AdminNav {
  const nav = useContext(AdminNavContext);
  if (!nav) throw new Error('useAdminNav must be used inside AdminApp');
  return nav;
}

export default function AdminApp() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const rawTab = searchParams.get('tab');
  const tab: AdminTab = isTab(rawTab) ? rawTab : 'overview';

  const go = useCallback(
    (next: AdminTab, extra: Record<string, string> = {}, options: { replace?: boolean } = {}) => {
      const query = new URLSearchParams({ tab: next, ...extra });
      const href = `${pathname}?${query.toString()}`;
      if (options.replace) router.replace(href, { scroll: false });
      else router.push(href, { scroll: false });
    },
    [router, pathname],
  );

  const [authed, setAuthed] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  // 재로그인마다 올린다 — 만료 중 불러오기에 실패한 탭이 다시 읽는 신호(`SessionRetry.tsx`).
  const [sessionEpoch, setSessionEpoch] = useState(0);

  const { registry: unsaved, hasUnsaved } = useUnsavedRegistry();
  const { confirm, dialog: confirmDialog } = useConfirm();

  // 한 번 연 탭은 숨기기만 한다 — 언마운트하면 업로드 대기(이미 Cloudinary에 있음)와 초안이 사라진다.
  const [visited, setVisited] = useState<ReadonlySet<AdminTab>>(() => new Set([tab]));
  if (!visited.has(tab)) setVisited(new Set([...visited, tab]));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/admin/auth');
        const body = res.ok ? await res.json() : null;
        if (!cancelled && body?.authed) setAuthed(true);
      } catch {
        // 네트워크 실패는 '로그인 안 됨'으로 취급한다.
      } finally {
        if (!cancelled) setSessionChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // 사이드바의 "주문" 옆 숫자: 입금 대기 + 준비 중. 탭을 옮길 때마다 다시 센다(주문 탭에서 처리하면 줄어든다).
  const [ordersTodo, setOrdersTodo] = useState(0);
  useEffect(() => {
    if (!authed) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/admin/overview', { cache: 'no-store' });
        if (!res.ok) return;
        const body = (await res.json()) as { counts?: { ordersByStatus?: Record<string, number> } };
        const by = body.counts?.ordersByStatus ?? {};
        if (!cancelled) setOrdersTodo((by.pending ?? 0) + (by.confirmed ?? 0));
      } catch {
        // 숫자는 덤이다 — 못 읽으면 표시하지 않는다.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authed, tab]);

  // 401이면 대시보드를 언마운트하지 않고 위에 로그인을 띄운다 — 쓰던 초안을 지킨다.
  useEffect(() => {
    const onUnauthorized = () => setSessionExpired(true);
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  async function logout() {
    // 로그아웃은 대시보드를 언마운트한다 — 쓰던 초안도 같이 사라진다.
    if (hasUnsaved && !(await confirm({ ...DISCARD_CONFIRM, confirmLabel: '버리고 로그아웃' }))) return;
    await fetch('/api/admin/auth', { method: 'DELETE' }).catch(() => undefined);
    setAuthed(false);
    setSessionExpired(false);
    setVisited(new Set([tab]));
  }

  if (!sessionChecked) {
    return <main className="min-h-screen bg-canvas" aria-hidden />;
  }

  if (!authed) {
    return (
      <AdminLogin
        onSuccess={() => {
          setAuthed(true);
          setSessionExpired(false);
        }}
      />
    );
  }

  const nav: AdminNav = { tab, params: new URLSearchParams(searchParams.toString()), go };

  const siteLinks = (
    <>
      {/* next/link가 아닌 <a>: 전체 이동이어야 초안이 있을 때 beforeunload 경고가 뜬다. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="rounded-md px-3 py-1.5 text-[13px] text-slate transition-colors hover:bg-muted/60 hover:text-ink">
        사이트로
      </a>
      <button
        type="button"
        onClick={logout}
        className="rounded-md px-3 py-1.5 text-left text-[13px] text-slate transition-colors hover:bg-muted/60 hover:text-ink"
      >
        로그아웃
      </button>
    </>
  );

  return (
    <UnsavedGuardProvider registry={unsaved}>
      <SessionEpochContext.Provider value={sessionEpoch}>
        <AdminNavContext.Provider value={nav}>
          <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[13rem_minmax(0,1fr)]">
            {confirmDialog}
            {sessionExpired && (
              <SessionExpiredDialog
                onSuccess={() => {
                  setSessionExpired(false);
                  setSessionEpoch(n => n + 1);
                }}
                onDismiss={() => setSessionExpired(false)}
              />
            )}

            {/* 큰 화면: 왼쪽 사이드바. 작은 화면: 위에 붙는 막대(이름 줄 + 가로로 넘기는 메뉴). 메뉴는 하나다. */}
            <aside className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r lg:bg-card lg:px-3 lg:py-6 lg:backdrop-blur-none">
              <div className="flex h-12 items-center justify-between px-4 lg:mb-6 lg:block lg:h-auto lg:px-3">
                <p className="font-serif text-xl font-medium tracking-tight text-forest">
                  phorage <span className="ml-1 align-middle text-[12px] font-normal tracking-normal text-muted-foreground [font-family:var(--font-body-stack)]">관리</span>
                </p>
                <div className="flex items-center gap-1 lg:hidden">{siteLinks}</div>
              </div>

              <div
                role="tablist"
                aria-label="관리 메뉴"
                className="flex gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none] lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0"
                onKeyDown={event => {
                  const index = ADMIN_TABS.findIndex(item => item.id === tab);
                  const next = tabKeyTarget(event.key, index, ADMIN_TABS.length);
                  if (next === null) return;
                  event.preventDefault();
                  const target = ADMIN_TABS[next].id;
                  go(target, {}, { replace: true });
                  document.getElementById(`admin-tab-${target}`)?.focus();
                }}
              >
                {ADMIN_TABS.map(item => {
                  const active = item.id === tab;
                  const count = item.id === 'orders' ? ordersTodo : 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      id={`admin-tab-${item.id}`}
                      aria-selected={active}
                      // 연 적 없는 탭의 패널은 아직 문서에 없다 — 없는 id를 가리키지 않는다.
                      aria-controls={visited.has(item.id) ? `admin-panel-${item.id}` : undefined}
                      tabIndex={active ? 0 : -1}
                      onClick={() => go(item.id)}
                      className={`flex shrink-0 items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ${
                        item.id === SECONDARY_FROM ? 'lg:mt-6' : ''
                      } ${active ? 'bg-muted font-medium text-ink' : 'text-slate hover:bg-muted/60 hover:text-ink'}`}
                    >
                      {item.label}
                      {count > 0 && (
                        <span className="min-w-5 rounded-full bg-brick/10 px-1.5 text-center text-[11px] font-medium tabular-nums text-brick">
                          {count}
                          <span className="sr-only">건 처리 대기</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-auto hidden flex-col gap-1 border-t border-border pt-4 lg:flex">{siteLinks}</div>
            </aside>

            <main className="min-w-0 pb-24">
              <header className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 md:px-10 lg:pt-10">
                <h1 className="text-xl font-semibold tracking-tight text-ink md:text-2xl">
                  {ADMIN_TABS.find(item => item.id === tab)?.label}
                </h1>
              </header>

              <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 md:px-10">
                {ADMIN_TABS.map(item =>
                  visited.has(item.id) ? (
                    <section
                      key={item.id}
                      id={`admin-panel-${item.id}`}
                      role="tabpanel"
                      aria-labelledby={`admin-tab-${item.id}`}
                      hidden={item.id !== tab}
                    >
                      {item.id === 'overview' && <OverviewTab active={tab === 'overview'} />}
                      {item.id === 'archive' && <ArchiveTab />}
                      {item.id === 'albums' && <AlbumsTab active={tab === 'albums'} />}
                      {item.id === 'shop' && <ShopTab />}
                      {item.id === 'orders' && <OrdersTab />}
                      {item.id === 'notes' && <NotesTab active={tab === 'notes'} />}
                      {item.id === 'settings' && <SettingsTab />}
                      {item.id === 'tools' && <ToolsTab active={tab === 'tools'} />}
                    </section>
                  ) : null,
                )}
              </div>
            </main>
          </div>
        </AdminNavContext.Provider>
      </SessionEpochContext.Provider>
    </UnsavedGuardProvider>
  );
}
