// 저장된 크기가 없을 때 쓰는 비율(가로÷세로). 아카이브에서 가장 흔한 3:2.
export const FALLBACK_RATIO = 1.5;

export function photoRatio(photo: { width?: number | null; height?: number | null }): number {
  return photo.width && photo.height ? photo.width / photo.height : FALLBACK_RATIO;
}

// 가장 짧은 열에 한 장씩 놓는다. 높이 단위는 열 폭=1: 사진 `1 / ratio` + 캡션 `extra`.
export function balanceColumns<T>(
  items: readonly T[],
  columns: number,
  ratioOf: (item: T) => number,
  extra = 0,
): T[][] {
  const cols: T[][] = Array.from({ length: Math.max(1, columns) }, () => []);
  const heights = cols.map(() => 0);
  for (const item of items) {
    let target = 0;
    for (let c = 1; c < cols.length; c++) {
      if (heights[c] < heights[target] - 1e-9) target = c;
    }
    cols[target].push(item);
    const ratio = ratioOf(item);
    heights[target] += (ratio > 0 ? 1 / ratio : 1 / FALLBACK_RATIO) + extra;
  }
  return cols;
}

/**
 * 몇 장 안 되는 사진을 열 높이가 고르게 나눈다. 순서대로 놓는 `balanceColumns`는 마지막 몇 장에서
 * 열 끝이 크게 어긋난다(8장이면 한 열이 한 장만 갖기도 한다). 긴 사진부터 가장 짧은 열에 놓고,
 * 열 안에서는 원래 순서(최신 위)를 지킨다.
 */
export function balanceColumnsByHeight<T>(
  items: readonly T[],
  columns: number,
  ratioOf: (item: T) => number,
  extra = 0,
): T[][] {
  const height = (item: T) => {
    const ratio = ratioOf(item);
    return (ratio > 0 ? 1 / ratio : 1 / FALLBACK_RATIO) + extra;
  };
  const cols: number[][] = Array.from({ length: Math.max(1, columns) }, () => []);
  const heights = cols.map(() => 0);
  const order = items.map((_, i) => i).toSorted((a, b) => height(items[b]) - height(items[a]) || a - b);
  for (const i of order) {
    let target = 0;
    for (let c = 1; c < cols.length; c++) {
      if (heights[c] < heights[target] - 1e-9) target = c;
    }
    cols[target].push(i);
    heights[target] += height(items[i]);
  }
  // 첫 사진(가장 최신)이 있는 열이 왼쪽에 오도록, 열을 맨 위 사진의 순서로 놓는다.
  return cols
    .map(col => col.toSorted((a, b) => a - b))
    .toSorted((a, b) => (a[0] ?? Infinity) - (b[0] ?? Infinity))
    .map(col => col.map(i => items[i]));
}

// 줄마다 다른 비율 합. 합이 작을수록 큰 사진의 줄이 된다 — 높이가 번갈아 바뀐다.
const ROW_SUMS = [2.1, 3.3, 2.5, 3.9, 2.2, 2.9];
// 합이 이보다 작으면 높이 상한(82svh)에 먼저 걸려 양옆이 빈다.
const MIN_ROW_SUM = 1.8;

/**
 * 앨범 사진을 폭을 채우는 줄로 나눈다. 순서는 그대로다. 한 줄의 사진은 비율만큼 폭을 나눠 가져
 * 높이가 같아지므로 자를 일이 없다. 반환값은 인덱스의 줄 목록.
 */
export function photoRows(ratios: readonly number[]): number[][] {
  const rows: number[][] = [];
  let row: number[] = [];
  let sum = 0;
  ratios.forEach((ratio, i) => {
    const want = ROW_SUMS[rows.length % ROW_SUMS.length];
    // 넣는 쪽이 목표에서 더 멀어지면 줄을 바꾼다.
    if (sum >= MIN_ROW_SUM && Math.abs(sum - want) <= Math.abs(sum + ratio - want)) {
      rows.push(row);
      row = [];
      sum = 0;
    }
    row.push(i);
    sum += ratio;
  });
  if (row.length > 0) {
    const last = rows.at(-1);
    // 한두 장만 남은 마지막 줄은 폭을 채우지 못한다 — 앞줄에 붙인다.
    if (last && sum < MIN_ROW_SUM) last.push(...row);
    else rows.push(row);
  }
  return rows;
}

// `.photo-row`의 휴대폰 규칙(flex-basis = 비율 × 200px, 간격 10px)과 같이 움직여야 한다. 폭은 390px 기기 기준.
const PHONE = { width: 350, basis: 200, gap: 10 };

/** 휴대폰에서 줄이 접힌 뒤 각 사진이 차지하는 폭의 몫(0–1). `sizes`에만 쓴다. */
export function phoneShares(ratios: readonly number[]): number[] {
  const shares: number[] = [];
  let line: number[] = [];
  let used = 0;
  const flush = () => {
    const sum = line.reduce((a, r) => a + r, 0);
    shares.push(...line.map(r => r / sum));
    line = [];
    used = 0;
  };
  for (const ratio of ratios) {
    const basis = ratio * PHONE.basis;
    if (line.length > 0 && used + PHONE.gap + basis > PHONE.width) flush();
    used += (line.length > 0 ? PHONE.gap : 0) + basis;
    line.push(ratio);
  }
  if (line.length > 0) flush();
  return shares;
}

export function albumFacts(
  photos: readonly { year?: number | null; location?: string | null }[],
  topPlaces = 3,
): { years: string | null; places: string[]; more: number } {
  const years = photos.map(p => p.year).filter((y): y is number => typeof y === 'number' && y > 0);
  const min = years.length ? Math.min(...years) : null;
  const max = years.length ? Math.max(...years) : null;
  const yearLabel = min === null || max === null ? null : min === max ? String(min) : `${min} – ${max}`;

  const counts = new Map<string, { label: string; n: number; first: number }>();
  photos.forEach((p, i) => {
    const label = p.location?.trim();
    if (!label || label === '-' || label === '—') return;
    const key = label.toLowerCase();
    const hit = counts.get(key);
    if (hit) hit.n++;
    else counts.set(key, { label, n: 1, first: i });
  });
  const ranked = [...counts.values()].sort((a, b) => b.n - a.n || a.first - b.first);
  return {
    years: yearLabel,
    places: ranked.slice(0, topPlaces).map(r => r.label),
    more: Math.max(0, ranked.length - topPlaces),
  };
}
