import { describe, expect, it } from 'vitest';
import { albumFacts, balanceColumns, balanceColumnsByHeight, phoneShares, photoRatio, photoRows } from '@/lib/layout-photos';

const ratio = (r: number) => ({ width: Math.round(r * 1000), height: 1000 });

describe('balanceColumns', () => {
  it('가장 짧은 열에 다음 사진을 놓아 끝을 맞춘다', () => {
    // 세로(0.5) 하나 뒤에 가로(2) 셋: 순서대로 흘리면 [세로, 가로] [가로, 가로].
    const items = [ratio(0.5), ratio(2), ratio(2), ratio(2)];
    const cols = balanceColumns(items, 2, photoRatio);
    // 세로 한 장(높이 2) 옆에 가로 셋(0.5 × 3 = 1.5)이 쌓인다.
    expect(cols[0]).toEqual([items[0]]);
    expect(cols[1]).toEqual([items[1], items[2], items[3]]);
  });

  it('열 안의 순서는 원래 순서를 지킨다', () => {
    const items = Array.from({ length: 10 }, (_, i) => ({ id: i, ...ratio(1 + (i % 3) * 0.3) }));
    for (const col of balanceColumns(items, 3, photoRatio)) {
      const ids = col.map(c => c.id);
      expect(ids).toEqual([...ids].sort((a, b) => a - b));
    }
  });

  it('모든 사진이 한 번씩 들어간다', () => {
    const items = Array.from({ length: 13 }, (_, i) => ({ id: i, ...ratio(0.7 + (i % 4) * 0.4) }));
    const flat = balanceColumns(items, 4, photoRatio).flat().map(i => i.id).sort((a, b) => a - b);
    expect(flat).toEqual(items.map(i => i.id));
  });

  it('크기를 모르는 사진은 3:2로 센다', () => {
    expect(photoRatio({ width: null, height: null })).toBe(1.5);
  });
});

describe('photoRows', () => {
  const mixed = Array.from({ length: 45 }, (_, i) => [0.75, 1.5, 0.67, 1, 1.78][(i * 7) % 5]);
  const sumOf = (ratios: number[], row: number[]) => row.reduce((a, i) => a + ratios[i], 0);

  it('순서를 지키고 모든 사진을 한 번씩 놓는다', () => {
    for (const n of [0, 1, 2, 3, 7, 45]) {
      const ratios = mixed.slice(0, n);
      expect(photoRows(ratios).flat()).toEqual(ratios.map((_, i) => i));
    }
  });

  it('줄마다 폭을 채울 만큼 담고, 줄 높이는 서로 다르다', () => {
    const sums = photoRows(mixed).map(row => sumOf(mixed, row));
    expect(Math.min(...sums)).toBeGreaterThanOrEqual(1.8);
    expect(Math.max(...sums)).toBeLessThan(6);
    expect(new Set(sums.map(s => s.toFixed(1))).size).toBeGreaterThan(2);
  });

  it('한 장만 남으면 앞줄에 붙인다', () => {
    const rows = photoRows([1.5, 0.75, 0.75]);
    expect(rows).toEqual([[0, 1, 2]]);
  });

  it('파노라마 한 장도 한 줄이 된다', () => {
    expect(photoRows([4])).toEqual([[0]]);
  });
});

describe('phoneShares', () => {
  it('가로 사진은 한 줄을, 세로 사진 둘은 반씩 차지한다', () => {
    expect(phoneShares([1.5, 0.75, 0.75])).toEqual([1, 0.5, 0.5]);
  });

  it('짝이 없는 세로 사진은 폭을 다 쓴다', () => {
    expect(phoneShares([0.75, 1.5])).toEqual([1, 1]);
  });
});

describe('albumFacts', () => {
  it('연도 범위와 많이 찍은 장소를 센다', () => {
    const facts = albumFacts([
      { year: 2019, location: 'Kyoto' },
      { year: 2017, location: 'Osaka' },
      { year: 2026, location: 'osaka' },
      { year: 2025, location: 'Fukuoka' },
      { year: 2025, location: '-' },
      { year: 2025, location: 'Nagano' },
    ]);
    expect(facts).toEqual({ years: '2017 – 2026', places: ['Osaka', 'Kyoto', 'Fukuoka'], more: 1 });
  });

  it('한 해뿐이면 범위가 아니라 그 해다', () => {
    expect(albumFacts([{ year: 2025, location: null }]).years).toBe('2025');
    expect(albumFacts([]).years).toBeNull();
  });
});

describe('balanceColumnsByHeight', () => {
  // 홈 "최근 올라온 사진"에 실제로 있던 여덟 장의 비율.
  const ratios = [0.75, 0.75, 4 / 3, 0.75, 1.5, 16 / 9, 2 / 3, 2 / 3];
  const items = ratios.map((r, id) => ({ id, ...ratio(r) }));
  const spread = (cols: (typeof items)[]) => {
    const h = cols.map(col => col.reduce((sum, p) => sum + 1 / photoRatio(p) + 0.12, 0));
    return Math.max(...h) - Math.min(...h);
  };

  it('순서대로 놓을 때보다 열 끝이 고르다', () => {
    const tight = balanceColumnsByHeight(items, 4, photoRatio, 0.12);
    expect(spread(tight)).toBeLessThan(spread(balanceColumns(items, 4, photoRatio, 0.12)));
    expect(spread(tight)).toBeLessThan(0.7);
  });

  it('모든 사진을 한 번씩 놓고, 열 안은 원래 순서이며 첫 사진이 첫 열 맨 위다', () => {
    const cols = balanceColumnsByHeight(items, 4, photoRatio, 0.12);
    expect(cols.flat().map(p => p.id).toSorted((a, b) => a - b)).toEqual(items.map(p => p.id));
    for (const col of cols) expect(col.map(p => p.id)).toEqual(col.map(p => p.id).toSorted((a, b) => a - b));
    expect(cols[0][0].id).toBe(0);
  });

  it('사진이 열보다 적으면 빈 열이 뒤에 남는다', () => {
    const cols = balanceColumnsByHeight(items.slice(0, 2), 4, photoRatio);
    expect(cols.map(col => col.length)).toEqual([1, 1, 0, 0]);
  });
});
