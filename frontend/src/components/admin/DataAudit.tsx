"use client";

import { useEffect, useState } from 'react';
import { adminFetch, errorMessage } from '@/lib/admin/client';
import { chunkIds, LOW_RES_LONG_SIDE, maintenanceIssueCount, type DataCheckReport } from '@/lib/admin/data-checks';
import { ARCHIVE_EXTRAS_MIGRATION, MAX_BULK, UPLOAD_PRIVACY_MIGRATION } from '@/lib/admin/limits';
import { useAdminNav } from './AdminApp';
import { EmptyLine, LoadingLine, MigrationNotice, SectionHeader, StatusLine, type Message } from './AdminUi';
import { BTN_SM, PANEL_CLASS } from './adminStyles';
import { IssueRow, PhotoIssueGroup } from './IssueRows';
import { useRetryAfterRelogin } from './SessionRetry';

/** "위치 정보 다시 확인"이 한 요청에 보내는 장수 — Admin API를 장당 한 번 쓴다(`MetadataRecheck`). */
const RECHECK_BATCH = 20;

interface AuditData {
  report: DataCheckReport;
  extrasMigrationPending?: boolean;
  privacyMigrationPending?: boolean;
}

/**
 * 옛 사진의 보정거리: 연도 불일치, 저해상도, 촬영 정보 없음, 위치가 남은 원본.
 * 새로 올리는 사진은 저장할 때 알아서 맞춰지므로 평소 개요에는 띄우지 않고 도구 탭에 둔다.
 */
export default function DataAudit({ active }: { active: boolean }) {
  const { go } = useAdminNav();
  const [data, setData] = useState<AuditData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    (async () => {
      try {
        const next = await adminFetch<AuditData>('/api/admin/overview');
        if (cancelled) return;
        setData(next);
        setError(null);
      } catch (e) {
        if (!cancelled) setError(errorMessage(e, '점검 결과를 불러오지 못했습니다.'));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [active, reloadKey]);

  useRetryAfterRelogin(error !== null && !data, () => setReloadKey(k => k + 1));

  async function syncYears(ids: number[], key: string) {
    setBusy(key);
    setMessage(null);
    try {
      let updated = 0;
      for (const chunk of chunkIds(ids, MAX_BULK)) {
        const result = await adminFetch<{ updated: number }>('/api/admin/photos/year-sync', 'POST', { ids: chunk });
        updated += result.updated;
      }
      setMessage({ tone: 'ok', text: `${updated}장의 연도를 촬영일에 맞췄습니다.` });
      setReloadKey(k => k + 1);
    } catch (e) {
      setMessage({ tone: 'error', text: errorMessage(e, '연도를 맞추지 못했습니다.') });
    } finally {
      setBusy(null);
    }
  }

  async function recheckLocation(ids: number[]) {
    setBusy('recheck');
    setMessage(null);
    try {
      let remaining = 0;
      for (const chunk of chunkIds(ids, RECHECK_BATCH)) {
        const result = await adminFetch<{ locationInOriginal: number }>('/api/admin/photos/metadata', 'POST', {
          ids: chunk,
        });
        remaining += result.locationInOriginal;
      }
      setMessage(
        remaining === 0
          ? { tone: 'ok', text: '다시 확인했습니다. 위치 정보가 남은 원본이 없습니다.' }
          : { tone: 'error', text: `다시 확인했습니다. ${remaining}장에 아직 위치 정보가 남아 있습니다.` },
      );
      setReloadKey(k => k + 1);
    } catch (e) {
      setMessage({ tone: 'error', text: errorMessage(e, '다시 확인하지 못했습니다.') });
    } finally {
      setBusy(null);
    }
  }

  if (!data) {
    return (
      <section className={`${PANEL_CLASS} p-5 md:p-6`}>
        {error ? <p role="alert" className="py-8 text-center text-sm text-brick">{error}</p> : <LoadingLine />}
      </section>
    );
  }

  const { report } = data;
  const count = maintenanceIssueCount(report);

  return (
    <section className={`${PANEL_CLASS} space-y-4 p-5 md:p-6`}>
      <SectionHeader
        title={count === 0 ? '사진 점검 — 이상 없음' : `사진 점검 ${count}건`}
        description="연도·해상도·촬영 정보·위치 정보가 어긋난 옛 사진입니다."
        actions={<button type="button" onClick={() => setReloadKey(k => k + 1)} className={`btn-outline ${BTN_SM}`}>다시 점검</button>}
      />
      {data.extrasMigrationPending && <MigrationNotice feature="연도·해상도·촬영 정보 점검" file={ARCHIVE_EXTRAS_MIGRATION} />}
      {!data.extrasMigrationPending && data.privacyMigrationPending && (
        <MigrationNotice feature="위치 정보가 남은 원본 점검" file={UPLOAD_PRIVACY_MIGRATION} />
      )}
      <StatusLine message={message} />
      {count === 0 ? (
        <EmptyLine>고칠 사진이 없습니다.</EmptyLine>
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {report.yearMismatches.length > 0 && (
            <PhotoIssueGroup
              kind="연도"
              summary={<>적힌 연도가 촬영일과 다른 사진 {report.yearMismatches.length}장</>}
              action={
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void syncYears(report.yearMismatches.map(item => item.id), 'year-all')}
                  className={`btn-outline ${BTN_SM} w-fit shrink-0`}
                >
                  {busy === 'year-all' ? '맞추는 중…' : '전부 촬영일에 맞추기'}
                </button>
              }
              items={report.yearMismatches}
              detail={item => <>연도 {item.year} · 촬영일 {item.taken_year}년</>}
              itemAction={item => (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void syncYears([item.id], `year-${item.id}`)}
                  className="link-underline text-[12px] text-forest disabled:opacity-50"
                >
                  {busy === `year-${item.id}` ? '맞추는 중…' : '촬영일에 맞추기'}
                </button>
              )}
              onOpen={item => go('archive', { album: item.album_slug, filter: 'yearmismatch' })}
            />
          )}
          {report.lowResolution.length > 0 && (
            <PhotoIssueGroup
              kind="저해상도"
              summary={<>긴 변이 {LOW_RES_LONG_SIDE}px보다 짧은 사진 {report.lowResolution.length}장</>}
              items={report.lowResolution}
              detail={item => <span className="tabular-nums">{item.width}×{item.height}</span>}
              onOpen={item => go('archive', { album: item.album_slug, filter: 'lowres' })}
            />
          )}
          {report.missingExif.map(item => (
            <IssueRow key={`x-${item.slug}`} kind="촬영 정보 없음" onFix={() => go('archive', { album: item.slug, filter: 'noexif' })}>
              <strong className="font-medium text-ink">{item.title}</strong> — 카메라도 촬영일도 없는 사진 {item.count}장
            </IssueRow>
          ))}
          {report.locationInOriginal.length > 0 && (
            <PhotoIssueGroup
              kind="위치 정보"
              summary={<>위치 정보가 남은 원본 {report.locationInOriginal.length}장 — 원본에서 GPS를 지운 뒤 다시 확인하세요.</>}
              action={
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void recheckLocation(report.locationInOriginal.map(item => item.id))}
                  className={`btn-outline ${BTN_SM} w-fit shrink-0`}
                >
                  {busy === 'recheck' ? '확인 중…' : '다시 확인'}
                </button>
              }
              items={report.locationInOriginal}
              onOpen={item => go('archive', { album: item.album_slug, filter: 'gps' })}
            />
          )}
        </ul>
      )}
    </section>
  );
}
