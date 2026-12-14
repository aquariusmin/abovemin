import { describe, expect, it, vi, afterEach } from 'vitest';
import {
  books, dayTicks, fmtDateKst, fmtDateTimeKst, fmtDayKst, fmtPct,
  lastCycle, parseBotName, parseEquityCurve, sortBots, staleness, type FleetBot,
} from '@/lib/quant';

afterEach(() => vi.useRealTimers());

describe('parseBotName()', () => {
  it('태그·전략·거래소·정지 상태를 분해한다', () => {
    expect(parseBotName('NASDAQ100 / scanner [TOSS·REAL] ⛔ HALTED(daily)')).toEqual({
      tag: 'NASDAQ100', strategy: 'scanner', venue: 'TOSS·REAL',
      real: true, halted: true, haltKind: 'daily',
    });
  });

  it('모의 계좌를 실자금으로 읽지 않는다', () => {
    expect(parseBotName('BTC / vb [KIS-MOCK]').real).toBe(false);
    expect(parseBotName('BTC / vb [KIS]').real).toBe(true);
    expect(parseBotName('BTC / vb').venue).toBeNull();
  });

  it('태그 안의 슬래시에 속지 않는다', () => {
    // 마지막 " / "로 잘라야 "BTC/USDT"가 살아남는다.
    const p = parseBotName('BTC/USDT / vb_entry55_exit20');
    expect(p.tag).toBe('BTC/USDT');
    expect(p.strategy).toBe('vb_entry55_exit20');
  });
});

describe('parseEquityCurve()', () => {
  it('ISO 문자열과 epoch를 모두 받는다', () => {
    expect(parseEquityCurve('[["2026-09-12T00:00:00Z", 100]]')[0].equity).toBe(100);
    expect(parseEquityCurve('[[1757635200000, 42]]')[0].ts).toBe(1757635200000);
  });

  it('깨진 행은 차트를 없애되 대시보드를 죽이지 않는다', () => {
    expect(parseEquityCurve('not json')).toEqual([]);
    expect(parseEquityCurve(null)).toEqual([]);
  });
});

describe('KST 날짜', () => {
  const kstMorning = Date.parse('2026-09-11T21:30:00Z'); // = 09-12 06:30 KST

  it('자정~오전 9시 KST를 전날로 밀지 않는다', () => {
    expect(fmtDateKst(kstMorning)).toBe('09/12');
    expect(fmtDayKst(kstMorning)).toBe('2026-09-12');
    expect(fmtDateTimeKst(kstMorning)).toBe('2026-09-12 06:30');
  });

  it('UTC와 KST가 같은 날인 시각도 맞다', () => {
    expect(fmtDayKst(Date.parse('2026-09-12T04:00:00Z'))).toBe('2026-09-12');
  });
});

describe('dayTicks()', () => {
  const day = 86_400_000;
  const base = Date.parse('2026-09-01T03:00:00Z'); // 09-01 12:00 KST

  it('하루에 눈금 하나만 남긴다', () => {
    const stamps = [base, base + 3600_000, base + 7200_000, base + day];
    const ticks = dayTicks(stamps);
    expect(ticks).toHaveLength(2);
    expect(ticks.map(fmtDayKst)).toEqual(['2026-09-01', '2026-09-02']);
  });

  it('라벨이 절대 중복되지 않는다', () => {
    const stamps = Array.from({ length: 90 }, (_, i) => base + i * day);
    const labels = dayTicks(stamps).map(fmtDateKst);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('길어져도 상한을 지키고 마지막 날은 항상 남긴다', () => {
    const stamps = Array.from({ length: 90 }, (_, i) => base + i * day);
    const ticks = dayTicks(stamps, 8);
    expect(ticks.length).toBeLessThanOrEqual(9); // 솎은 8개 + 마지막
    expect(ticks.at(-1)).toBe(stamps.at(-1));
  });

  it('빈 입력에도 터지지 않는다', () => {
    expect(dayTicks([])).toEqual([]);
  });
});

describe('staleness()', () => {
  it('마지막 사이클 기준으로 살았는지 판단한다', () => {
    const now = Date.parse('2026-09-12T00:00:00Z');
    vi.useFakeTimers();
    vi.setSystemTime(now);
    expect(staleness(now - 1 * 3600_000)).toBe('live');
    expect(staleness(now - 48 * 3600_000)).toBe('lagging');
    expect(staleness(now - 200 * 3600_000)).toBe('stale');
    expect(staleness('garbage')).toBe('stale');
  });

  it('넘겨받은 기준 시각으로 판단한다 — 서버와 하이드레이션이 같은 답을 내도록', () => {
    const renderedAt = Date.parse('2026-09-12T00:00:00Z');
    vi.useFakeTimers();
    vi.setSystemTime(renderedAt + 100 * 3600_000);
    const seen = renderedAt - 1 * 3600_000;
    expect(staleness(seen, renderedAt)).toBe('live');
    expect(staleness(seen)).toBe('stale');
  });
});

describe('lastCycle()', () => {
  it('곡선의 마지막 점을 쓰고, 없으면 동기화 시각으로 떨어진다', () => {
    const ts = Date.parse('2026-09-11T00:00:00Z');
    expect(lastCycle([{ ts, equity: 1 }], '2026-09-12T00:00:00Z')).toBe(ts);
    expect(lastCycle([], '2026-09-12T00:00:00Z')).toBe(Date.parse('2026-09-12T00:00:00Z'));
  });
});

describe('books()', () => {
  const bot = (over: Partial<FleetBot>): FleetBot => ({
    id: 'x', bot_name: 'T / s', strategy: 's', market: 'stock', equity: 100,
    pnl_pct: 0, day_pnl_pct: null, position_pct: null, holdings_count: null, holdings: null,
    fills_count: null, last_fill: null, cash: null, currency: 'USD', mark: null,
    equity_curve: null, updated_at: '2026-09-12T00:00:00Z', ...over,
  });

  it('실자금과 모의를 절대 한 칸에 합치지 않는다', () => {
    const { real, sim } = books([
      bot({ id: 'a', bot_name: 'A / s [TOSS·REAL]', equity: 1000 }),
      bot({ id: 'b', bot_name: 'B / s [KIS-MOCK]', equity: 5000 }),
    ]);
    expect(real.map(b => b.equity)).toEqual([1000]);
    expect(sim.map(b => b.equity)).toEqual([5000]);
  });

  it('통화가 다르면 칸도 나뉜다', () => {
    const { real } = books([
      bot({ id: 'a', bot_name: 'A / s [KIS]', equity: 100, currency: 'USD' }),
      bot({ id: 'b', bot_name: 'B / s [KIS]', equity: 200, currency: 'KRW' }),
    ]);
    expect(real).toHaveLength(2);
    expect(real.map(b => b.currency).sort()).toEqual(['KRW', 'USD']);
  });
});

describe('fmtPct()', () => {
  it('양수에 부호를 붙이고 없는 값은 대시로 둔다', () => {
    expect(fmtPct(24.375)).toBe('+24.38%');
    expect(fmtPct(-3)).toBe('-3.00%');
    expect(fmtPct(null)).toBe('—');
  });
});

describe('sortBots()', () => {
  const bot = (id: string, day: number | null, equity = 100): FleetBot => ({
    id, bot_name: `${id} / s`, strategy: 's', market: 'stock', equity,
    pnl_pct: 0, day_pnl_pct: day, position_pct: null, holdings_count: null, holdings: null,
    fills_count: null, last_fill: null, cash: null, currency: 'USD', mark: null,
    equity_curve: null, updated_at: '2026-09-12T00:00:00Z',
  });
  const ids = (bs: FleetBot[]) => bs.map(b => b.id);

  it('숫자 열은 방향대로 정렬한다', () => {
    const bs = [bot('a', 1, 300), bot('b', 2, 100), bot('c', 3, 200)];
    expect(ids(sortBots(bs, 'equity', 'desc'))).toEqual(['a', 'c', 'b']);
    expect(ids(sortBots(bs, 'equity', 'asc'))).toEqual(['b', 'c', 'a']);
  });

  it('값이 없는 행은 어느 방향이든 맨 뒤에 둔다', () => {
    const bs = [bot('a', null), bot('b', -5), bot('c', 4)];
    expect(ids(sortBots(bs, 'day_pnl_pct', 'desc'))).toEqual(['c', 'b', 'a']);
    expect(ids(sortBots(bs, 'day_pnl_pct', 'asc'))).toEqual(['b', 'c', 'a']);
  });

  it('문자열 열은 사전순으로 정렬하고 원본을 건드리지 않는다', () => {
    const bs = [bot('b', 0), bot('a', 0), bot('c', 0)];
    expect(ids(sortBots(bs, 'bot_name', 'asc'))).toEqual(['a', 'b', 'c']);
    expect(ids(sortBots(bs, 'bot_name', 'desc'))).toEqual(['c', 'b', 'a']);
    expect(ids(bs)).toEqual(['b', 'a', 'c']);
  });
});

describe('timeWeightedReturns()', () => {
  const at = (iso: string, equity: number) => ({ ts: Date.parse(iso), equity });
  const curve = [
    at('2026-09-29T15:00:00Z', 1000),
    at('2026-09-30T15:00:00Z', 1100), // +10% from prices
    at('2026-10-01T15:00:00Z', 3100), // +2000 deposit, flat prices
    at('2026-10-02T15:00:00Z', 2790), // -10%
  ];

  it('입금을 수익으로 세지 않는다', async () => {
    const { timeWeightedReturns } = await import('@/lib/quant');
    const r = timeWeightedReturns(curve, [{ date: '2026-10-01', amount: 2000 }]);
    expect(r.map((p) => Number(p.ret.toFixed(4)))).toEqual([0, 10, 10, -1]);
  });

  it('입출금을 모르면 원시 자산 변화 그대로다', async () => {
    const { timeWeightedReturns } = await import('@/lib/quant');
    const r = timeWeightedReturns(curve, null);
    expect(r[2].ret).toBeCloseTo(210);
  });

  it('첫 지점 이전의 입금은 이미 기준에 들어 있다', async () => {
    const { timeWeightedReturns } = await import('@/lib/quant');
    const r = timeWeightedReturns(curve, [{ date: '2026-09-10', amount: 300 }]);
    expect(r[1].ret).toBeCloseTo(10);
  });
});

describe('benchmarkReturns()', () => {
  it('각 지점 날짜 이하의 마지막 종가를 첫 지점 기준으로 맞춘다', async () => {
    const { benchmarkReturns } = await import('@/lib/quant');
    const stamps = ['2026-10-03T15:00:00Z', '2026-10-04T15:00:00Z', '2026-10-05T15:00:00Z'].map(Date.parse);
    const closes: [string, number][] = [['2026-10-02', 100], ['2026-10-05', 110]];
    // 10-03·10-04는 주말: 금요일 종가를 그대로 쓴다.
    expect(benchmarkReturns(stamps, closes)).toEqual([0, 0, expect.closeTo(10)]);
  });

  it('지수 데이터보다 앞선 지점은 비워 둔다', async () => {
    const { benchmarkReturns } = await import('@/lib/quant');
    const stamps = ['2026-10-01T15:00:00Z', '2026-10-05T15:00:00Z'].map(Date.parse);
    expect(benchmarkReturns(stamps, [['2026-10-02', 100], ['2026-10-05', 120]])).toEqual([null, 0]);
  });
});

describe('drawdowns()', () => {
  it('수익률 지수의 고점 대비 하락이다', async () => {
    const { drawdowns } = await import('@/lib/quant');
    const dd = drawdowns([{ ts: 1, ret: 0 }, { ts: 2, ret: 10 }, { ts: 3, ret: -1 }]);
    expect(dd.map((d) => Number(d.dd.toFixed(2)))).toEqual([0, 0, -10]);
  });
});

describe('versusBenchmark()', () => {
  it('입출금을 모르면 비교하지 않는다', async () => {
    const { versusBenchmark } = await import('@/lib/quant');
    const bot = {
      equity_curve: JSON.stringify([['2026-10-05T15:00:00Z', 100], ['2026-10-06T15:00:00Z', 110]]),
      benchmark: { symbol: '^NDX', label: 'Nasdaq-100', closes: [['2026-10-05', 100], ['2026-10-06', 105]] },
    } as unknown as FleetBot;
    expect(versusBenchmark(bot)).toBeNull();
    const v = versusBenchmark({ ...bot, cash_flows: [] });
    expect(v?.bot).toBeCloseTo(10);
    expect(v?.index).toBeCloseTo(5);
  });
});

describe('orderBots() / fmtAgoKo()', () => {
  it('실자금 봇을 먼저, 그다음 자산 순으로 둔다', async () => {
    const { orderBots } = await import('@/lib/quant');
    const bots = [
      { id: 'mock-big', bot_name: 'SP500 / scanner [KIS-MOCK]', equity: 50_000 },
      { id: 'real-small', bot_name: 'NASDAQ100 / scanner [TOSS·REAL]', equity: 2_000 },
      { id: 'real-big', bot_name: 'KOSPI200 / scanner [TOSS·REAL]', equity: 3_000 },
    ] as FleetBot[];
    expect(orderBots(bots).map((b) => b.id)).toEqual(['real-big', 'real-small', 'mock-big']);
  });

  it('한국어 상대 시간', async () => {
    const { fmtAgoKo } = await import('@/lib/quant');
    const now = Date.parse('2026-12-15T00:00:00Z');
    expect(fmtAgoKo(now - 30_000, now)).toBe('방금');
    expect(fmtAgoKo(now - 5 * 60_000, now)).toBe('5분 전');
    expect(fmtAgoKo(now - 3 * 86_400_000, now)).toBe('3일 전');
  });
});
