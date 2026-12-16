import { describe, expect, it } from 'vitest';
import { pickHourPhoto, seoulHour } from '@/lib/hero-hour';

const big = { width: 1500, height: 1000 };
const at = (h: number) => `2025-08-21T${String(h).padStart(2, '0')}:30:00+00:00`;
// 서울 21시 = UTC 12시.
const seoul21 = new Date('2026-12-16T12:10:00Z');

describe('seoulHour()', () => {
  it('UTC를 서울 시로', () => {
    expect(seoulHour(seoul21)).toBe(21);
    expect(seoulHour(new Date('2026-12-16T15:00:00Z'))).toBe(0);
  });
});

describe('pickHourPhoto()', () => {
  it('같은 시에 찍은 사진(찍은 곳의 벽시계 시각)을 고른다', () => {
    const photos = [
      { id: 1, src: 'a', taken_at: at(9), ...big },
      { id: 2, src: 'b', taken_at: at(21), ...big },
    ];
    expect(pickHourPhoto(photos, seoul21)?.id).toBe(2);
  });

  it('없으면 가까운 시로 넓힌다 — 23시와 0시는 붙어 있다', () => {
    const photos = [
      { id: 1, src: 'a', taken_at: at(17), ...big },
      { id: 2, src: 'b', taken_at: at(0), ...big },
    ];
    const seoul23 = new Date('2026-12-16T14:10:00Z');
    expect(pickHourPhoto(photos, seoul23)?.id).toBe(2);
  });

  it('작은 사진, 날짜 없는 사진은 건너뛰고, 세 시간 안에 없으면 null', () => {
    const photos = [
      { id: 1, src: 'a', taken_at: at(21), width: 800, height: 600 },
      { id: 2, src: 'b', taken_at: null, ...big },
      { id: 3, src: 'c', taken_at: at(9), ...big },
    ];
    expect(pickHourPhoto(photos, seoul21)).toBeNull();
  });

  it('같은 시간 안에서는 같은 사진', () => {
    const photos = [1, 2, 3, 4, 5].map(id => ({ id, src: String(id), taken_at: at(21), ...big }));
    const a = pickHourPhoto(photos, new Date('2026-12-16T12:01:00Z'));
    const b = pickHourPhoto(photos, new Date('2026-12-16T12:59:00Z'));
    expect(a?.id).toBe(b?.id);
  });
});
