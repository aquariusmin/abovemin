import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { palette } from '@/lib/palette';

export const runtime = 'nodejs';
export const alt = 'Oddly Town — 화면 구석에서 자라는 작은 픽셀 마을';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/**
 * Oddly Town 공유 카드. 마을 그림은 `assets/oddly-town-og.png`(public의 town-day.png를
 * 최근접 보간으로 정확히 2배 한 것)을 원래 크기로 그린다 — satori가 키우면 픽셀이 뭉개진다.
 */
export default async function OddlyTownOgImage() {
  const [fraunces, plexKr, town] = await Promise.all([
    readFile(join(process.cwd(), 'assets/Fraunces-SemiBold.ttf')),
    readFile(join(process.cwd(), 'assets/IBMPlexSansKR-Medium.ttf')),
    readFile(join(process.cwd(), 'assets/oddly-town-og.png')),
  ]);
  const townSrc = `data:image/png;base64,${town.toString('base64')}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 56px 0 72px',
          background: palette.background,
          fontFamily: 'IBM Plex Sans KR',
        }}
      >
        <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, right: 0, height: 14, background: palette.forest }} />
        <div style={{ display: 'flex', position: 'absolute', top: 14, left: 0, right: 0, height: 4, background: palette.moss }} />

        <div style={{ display: 'flex', flexDirection: 'column', width: 430 }}>
          <div style={{ fontSize: 22, color: palette.fern, letterSpacing: 6, textTransform: 'uppercase' }}>A small Mac app</div>
          <div style={{ fontFamily: 'Fraunces', fontSize: 72, color: palette.ink, letterSpacing: -2, marginTop: 18, lineHeight: 1 }}>
            Oddly Town
          </div>
          <div style={{ fontSize: 28, color: palette.forest, marginTop: 22 }}>Less Distraction, More Life.</div>
          <div style={{ fontSize: 24, color: palette.slate, marginTop: 26, lineHeight: 1.5, wordBreak: 'keep-all' }}>
            화면 구석에서 작은 픽셀 마을이 조용히 자랍니다. 무료 · 오픈소스 베타.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            padding: 16,
            background: '#ffffff',
            border: `1px solid ${palette.border}`,
            borderRadius: 20,
          }}
        >
          <img src={townSrc} width={560} height={240} alt="" style={{ borderRadius: 10 }} />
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
