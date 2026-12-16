"use client";

import { useState, type ReactNode } from 'react';
import type { PhotoIssue } from '@/lib/admin/data-checks';
import { BTN_SM, CHIP_KO } from './adminStyles';

/** 개요와 도구 탭이 같이 쓰는 점검 줄. */

const PHOTO_ISSUE_PREVIEW = 5;

export function PhotoIssueGroup<T extends PhotoIssue>({
  kind,
  summary,
  action,
  items,
  detail,
  itemAction,
  onOpen,
}: {
  kind: string;
  summary: ReactNode;
  action?: ReactNode;
  items: T[];
  detail?: (item: T) => ReactNode;
  itemAction?: (item: T) => ReactNode;
  onOpen: (item: T) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? items : items.slice(0, PHOTO_ISSUE_PREVIEW);
  return (
    <li className="space-y-2 py-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <span className={`chip ${CHIP_KO} w-fit shrink-0 border-border text-slate`}>{kind}</span>
        <span className="min-w-0 flex-1 text-sm text-ink-body">{summary}</span>
        {action}
      </div>
      <ul className="space-y-1.5 border-l border-border pl-3 sm:ml-2">
        {shown.map(item => (
          <li key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
            <span className="min-w-0 text-ink-body">
              <span className="text-muted-foreground">{item.album_title}</span>
              {' · '}
              <span className="font-medium text-ink">{item.title?.trim() || '제목 없음'}</span>
              {detail && <span className="text-slate"> — {detail(item)}</span>}
            </span>
            <span className="flex items-center gap-3">
              {itemAction?.(item)}
              <button type="button" onClick={() => onOpen(item)} className="link-underline text-[12px] text-slate">
                보기 <span aria-hidden>→</span>
              </button>
            </span>
          </li>
        ))}
        {items.length > PHOTO_ISSUE_PREVIEW && (
          <li>
            <button
              type="button"
              onClick={() => setExpanded(v => !v)}
              aria-expanded={expanded}
              className="text-[12px] text-slate underline-offset-2 hover:underline"
            >
              {expanded ? '접기' : `${items.length - PHOTO_ISSUE_PREVIEW}장 더 보기`}
            </button>
          </li>
        )}
      </ul>
    </li>
  );
}

export function IssueRow({
  kind,
  children,
  onFix,
  fixLabel = '고치기',
}: {
  kind: string;
  children: ReactNode;
  onFix: () => void;
  fixLabel?: string;
}) {
  return (
    <li className="flex items-center gap-3 py-3 sm:gap-4">
      <span className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
        <span className={`chip ${CHIP_KO} w-fit shrink-0 border-border text-slate`}>{kind}</span>
        <span className="min-w-0 flex-1 text-sm text-ink-body">{children}</span>
      </span>
      <button type="button" onClick={onFix} className={`btn-outline ${BTN_SM} w-fit shrink-0`}>
        {fixLabel} <span aria-hidden>→</span>
      </button>
    </li>
  );
}
