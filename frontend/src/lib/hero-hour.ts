// 홈 첫 사진을 "지금 이 시각에 찍은 사진"으로 고른다(관리 화면 `hero_mode = 'hour'`).
// `taken_at`은 벽시계 시각을 UTC 자리에 둔 값이라(`timeline.ts`) 찍은 곳의 시각을 UTC로 읽는다.
// 서울 밤 9시에는 어디서 찍었든 밤 9시 무렵의 사진이 걸린다.

export interface HourSource {
  id: number;
  src: string;
  taken_at?: string | null;
  width?: number | null;
  height?: number | null;
}

/** 첫 화면에 걸 만큼 큰 사진만. 긴 변이 이보다 짧으면 크게 걸 때 흐리다. */
export const HERO_MIN_LONG_SIDE = 1200;

/** 같은 시각의 사진이 없으면 앞뒤로 이 시간까지 넓혀 찾는다. */
const MAX_SPREAD = 3;

export function seoulHour(now: Date): number {
  const hour = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', hour: 'numeric', hourCycle: 'h23' })
    .formatToParts(now)
    .find(p => p.type === 'hour')?.value;
  return Number(hour) % 24;
}

/** 서울 기준 날짜와 시. 같은 시간 안에서는 같은 사진, 시·날이 바뀌면 다른 사진. */
function seed(now: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(now);
  const key = parts.filter(p => p.type !== 'literal').map(p => p.value).join('-');
  let h = 2166136261;
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

function takenHour(takenAt: string | null | undefined): number | null {
  if (!takenAt) return null;
  const date = new Date(takenAt);
  return Number.isNaN(date.getTime()) ? null : date.getUTCHours();
}

/** 시계 위 거리(23시와 0시는 1시간 차이). */
const hourDistance = (a: number, b: number) => Math.min(Math.abs(a - b), 24 - Math.abs(a - b));

/**
 * 지금 서울 시각과 같은 시(없으면 ±1, ±2, ±3시간)에 찍은 사진 하나. 맞는 사진이 없으면 null —
 * 그때는 관리 화면에서 고른 사진을 쓴다. 같은 시간 안에서는 늘 같은 사진이 나온다.
 */
export function pickHourPhoto<T extends HourSource>(photos: readonly T[], now: Date): T | null {
  const hour = seoulHour(now);
  const usable = photos
    .filter(p => p.width && p.height && Math.max(p.width, p.height) >= HERO_MIN_LONG_SIDE)
    .map(p => ({ photo: p, hour: takenHour(p.taken_at) }))
    .filter((e): e is { photo: T; hour: number } => e.hour !== null);

  for (let spread = 0; spread <= MAX_SPREAD; spread++) {
    const matches = usable
      .filter(e => hourDistance(e.hour, hour) === spread)
      .map(e => e.photo)
      .toSorted((a, b) => a.id - b.id);
    if (matches.length > 0) return matches[seed(now) % matches.length];
  }
  return null;
}
