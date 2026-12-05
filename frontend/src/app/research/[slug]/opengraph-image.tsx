import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { getReport, getReports } from '@/lib/research/load';
import { palette } from '@/lib/palette';

export const runtime = 'nodejs';
export const alt = 'phorage Research 보고서';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// 보고서 페이지와 같은 목록 — 빌드 때 보고서마다 카드를 한 장씩 만든다.
export async function generateStaticParams() {
  return (await getReports()).map(r => ({ slug: r.slug }));
}

/**
 * 보고서 공유 카드: 제목·기업·발행일. 유튜브 설명란이나 메신저에 링크를 걸면 이 카드가 뜬다.
 * 제목이 한글이라 IBM Plex Sans KR을 싣는다(사이트의 한글 서체, `assets/README.md`).
 */
export default async function ResearchOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const report = await getReport((await params).slug);
  const [fraunces, plexKr] = await Promise.all([
    readFile(join(process.cwd(), 'assets/Fraunces-SemiBold.ttf')),
    readFile(join(process.cwd(), 'assets/IBMPlexSansKR-Medium.ttf')),
  ]);

  const title = report?.title ?? 'phorage Research';
  const company = report
    ? [report.company.name_ko ?? report.company.name, report.company.ticker].filter(Boolean).join(' · ')
    : '';
  const date = report?.published_at.replaceAll('-', '.') ?? '';
  const summary = report?.summary ?? '';
  const titleSize = title.length > 28 ? 56 : title.length > 18 ? 66 : 76;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '78px 88px 64px',
          background: palette.background,
          fontFamily: 'IBM Plex Sans KR',
        }}
      >
        <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, right: 0, height: 14, background: palette.forest }} />
        <div style={{ display: 'flex', position: 'absolute', top: 14, left: 0, right: 0, height: 4, background: palette.moss }} />

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 24, color: palette.fern, letterSpacing: 6, textTransform: 'uppercase' }}>
            {company ? `Research · ${company}` : 'Research'}
          </div>
          <div
            style={{
              marginTop: 30,
              fontSize: titleSize,
              lineHeight: 1.25,
              color: palette.ink,
              letterSpacing: -1,
              maxWidth: 1000,
              wordBreak: 'keep-all',
            }}
          >
            {title}
          </div>
          {summary && (
            <div
              style={{
                display: 'block',
                marginTop: 26,
                fontSize: 26,
                lineHeight: 1.55,
                color: palette.slate,
                maxWidth: 1000,
                wordBreak: 'keep-all',
                lineClamp: 3,
              }}
            >
              {summary}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontFamily: 'Fraunces', fontSize: 44, color: palette.forest, letterSpacing: -1 }}>phorage</div>
            <div style={{ fontSize: 20, color: palette.slate, marginTop: 6 }}>공시와 재무제표로 읽는 기업분석</div>
          </div>
          <div style={{ fontSize: 22, color: palette.mutedForeground }}>{date}</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Fraunces', data: fraunces, style: 'normal', weight: 600 },
        { name: 'IBM Plex Sans KR', data: plexKr, style: 'normal', weight: 500 },
      ],
    },
  );
}
