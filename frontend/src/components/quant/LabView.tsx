"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { EquityChart, type EquityView } from "@/components/quant/EquityChart";
import { HoldingsTable, signTone } from "@/components/quant/HoldingsTable";
import { cx } from "@/components/quant/Panel";
import {
  flowsKnown, fmtAgoKo, fmtAmount, fmtPct, lastCycle, orderBots, parseBotName, parseEquityCurve,
  staleness, versusBenchmark, type FleetBot,
} from "@/lib/quant";

const REFRESH_MS = 60_000;

// Universe tags as people say them. Anything unlisted shows its tag as-is.
const TAG_NAMES: Record<string, string> = {
  NASDAQ100: "나스닥100",
  SP500: "S&P 500",
  KOSPI200: "코스피200",
};

const HALT_HELP: Record<string, string> = {
  daily: "하루 손실 한도에 닿아서 오늘은 쉬어요. UTC 자정(한국 시간 오전 9시)이 지나면 알아서 다시 거래합니다.",
  kill_switch: "운영자가 직접 멈춰 둔 상태예요. 멈춤 파일을 지우면 다음 주기부터 다시 거래합니다.",
  terminal: "누적 손실 한도에 닿아서 멈췄어요. 운영자가 확인하기 전까지는 다시 거래하지 않습니다.",
};

/** A typographic minus for the display figures; the shared formatters keep ASCII. */
const minus = (s: string) => s.replace(/^-/, "−");

/**
 * One page per bot: the answer first (return against its index), then the chart, the book, and the
 * operational detail folded away. More bots add a switcher at the top, never a second layout.
 */
export function LabView({
  initialBots,
  selectedId,
  renderedAt,
}: {
  initialBots: FleetBot[] | null;
  /** Absent on /lab: the first bot in `orderBots` order. */
  selectedId?: string;
  renderedAt: number;
}) {
  const { bots, error, lastFetched, now } = useFleetFeed(initialBots, renderedAt);
  const [view, setView] = useState<EquityView>("return");

  const frame = (children: React.ReactNode) => (
    <main className="lab-view min-h-screen bg-[var(--background)] px-4 pb-24 pt-10 sm:px-6 md:px-10 md:pt-16">
      <div className="mx-auto max-w-[1200px]">{children}</div>
    </main>
  );

  if (!bots) {
    return frame(
      <p className="py-24 text-[var(--slate)]">
        {error ? `거래 서버 데이터를 불러오지 못했어요 (${error}). 조금 있다가 다시 시도합니다.` : "불러오는 중이에요."}
      </p>,
    );
  }
  const ordered = orderBots(bots);
  const bot = selectedId ? ordered.find((b) => b.id === selectedId) : ordered[0];
  if (!bot) {
    return frame(<p className="py-24 text-[var(--slate)]">아직 동기화된 봇이 없어요.</p>);
  }

  const name = parseBotName(bot.bot_name);
  const title = TAG_NAMES[name.tag] ?? name.tag;
  const points = parseEquityCurve(bot.equity_curve);
  const seen = lastCycle(points, bot.updated_at);
  const age = staleness(seen, now);
  const vs = versusBenchmark(bot);
  const known = flowsKnown(bot);
  const days = points.length >= 2 ? Math.round((points[points.length - 1].ts - points[0].ts) / 86_400_000) : 0;
  const cashPct = bot.position_pct === null ? null : Math.max(0, 100 - bot.position_pct);
  const held = bot.holdings ? Object.keys(bot.holdings).length : 0;

  return frame(
    <>
      {ordered.length > 1 ? (
        <nav aria-label="봇 선택" className="mb-10 flex flex-wrap gap-2">
          {ordered.map((b) => {
            const n = parseBotName(b.bot_name);
            return (
              <Link key={b.id} href={`/lab/bot/${encodeURIComponent(b.id)}`} className="lab-toggle"
                    aria-current={b.id === bot.id ? "page" : undefined}>
                {TAG_NAMES[n.tag] ?? n.tag}
                {n.real ? null : <span className="ml-1.5 opacity-75">모의</span>}
              </Link>
            );
          })}
        </nav>
      ) : null}

      {/* ── Status, in words ── */}
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-[var(--slate)]">
        <span className="flex items-center gap-2">
          <span aria-hidden className={cx("h-2 w-2 rounded-full",
            name.halted ? "bg-[var(--lab-critical)]" : age === "live" ? "bg-[var(--lab-good)]" : "bg-[var(--lab-warning)]")} />
          <span className={cx(name.halted ? "text-[var(--lab-critical)]" : age === "live" ? "text-[var(--ink)]" : "text-[var(--lab-warning)]")}>
            {name.halted ? "멈춤" : age === "live" ? "거래 중" : "거래가 늦어지고 있어요"}
          </span>
        </span>
        <span suppressHydrationWarning>마지막 거래 {fmtAgoKo(seen, now)}</span>
        <span>
          {name.real ? "실계좌" : "모의 계좌"}
          {name.venue ? ` · ${name.venue}` : ""}
        </span>
      </p>

      {error ? (
        <p role="status" className="mt-2 text-[14px] text-[var(--lab-warning)]">
          새로고침이 안 돼서 {lastFetched ? <span suppressHydrationWarning>{fmtAgoKo(lastFetched, now)}</span> : "이전"} 데이터를 보여주고 있어요.
        </p>
      ) : null}

      {name.halted ? (
        <p role="alert" className="mt-6 rounded-[var(--radius-sm)] border-l-2 border-[var(--lab-critical)] bg-[color-mix(in_srgb,var(--lab-critical)_6%,transparent)] px-4 py-3 text-[var(--ink-body)]">
          {HALT_HELP[name.haltKind ?? ""] ?? "거래가 멈춰 있어요. 보유 종목은 정리했고, 주기마다 다시 확인합니다."}
        </p>
      ) : null}

      {/* ── The answer ── */}
      <header className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end lg:gap-14">
        <h1 className="lab-h1">
          {title} 봇
          <br />
          {vs ? <>{days}일 수익률 </> : <>누적 수익률 </>}
          <span className="lab-italic tnum text-[var(--primary)]">{minus(fmtPct(vs ? vs.bot : bot.pnl_pct, 1))}</span>
        </h1>
        <div className="space-y-3 text-[16px] leading-[1.75] text-[var(--slate)]">
          {vs ? (
            <p>
              같은 기간 {vs.label} 수익률은 <span className="tnum text-[var(--ink)]">{minus(fmtPct(vs.index, 1))}</span>였어요.
              지수보다{" "}
              <span className={cx("tnum whitespace-nowrap", signTone(vs.bot - vs.index))}>
                {Math.abs(vs.bot - vs.index).toFixed(1)}%p {vs.bot >= vs.index ? "앞서" : "뒤처져"}
              </span>{" "}
              있습니다.
            </p>
          ) : (
            <p>
              원금 기준이에요.{" "}
              {known ? "지수 데이터가 들어오면 같은 기간 지수랑 나란히 보여줍니다." : "입출금 기록이 들어오면 같은 기간 지수랑 비교해서 보여줍니다."}
            </p>
          )}
          <p className="text-[14px]">
            실제 돈으로 거래하고 있는 자동매매 봇이에요. 숫자는 거래 서버에서 몇 분마다 받아옵니다.
          </p>
        </div>
      </header>

      {/* ── Figures ── */}
      <dl className="mt-12 grid grid-cols-2 border-t border-[var(--border)] lg:grid-cols-4">
        <Figure label="자산" value={fmtAmount(bot.equity, bot.currency, 2)} />
        <Figure label="오늘" value={minus(fmtPct(bot.day_pnl_pct))} tone={signTone(bot.day_pnl_pct)}
                sub={bot.day_pnl_pct === null || bot.day_pnl_pct === undefined ? "지난 거래 기록 없음" : "지난 거래 대비"} />
        <Figure label="원금 대비" value={minus(fmtPct(bot.pnl_pct))} tone={signTone(bot.pnl_pct)} />
        <Figure label="현금" value={fmtAmount(bot.cash, bot.currency, 2)}
                sub={cashPct === null ? undefined : `${Math.round(cashPct)}% · ${held}종목 보유`} />
      </dl>

      {/* ── Return ── */}
      <section className="mt-24" aria-labelledby="lab-return">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="lab-return" className="lab-h2">
              {view === "return" ? <>수익률과 <span className="lab-italic text-[var(--primary)]">{bot.benchmark?.label ?? "index"}</span></> : "계좌 자산"}
            </h2>
            <p className="mt-2 max-w-[620px] text-[var(--slate)]">
              {view === "return"
                ? known
                  ? "입출금은 빼고, 하루하루 수익률을 이어 붙여서 계산했어요."
                  : "아직 입출금 기록이 없어서 입금한 날도 수익처럼 보여요."
                : "계좌 잔고 그대로라서 입금한 날은 그만큼 올라가요."}
            </p>
          </div>
          <div role="group" aria-label="차트" className="flex gap-2">
            <button type="button" className="lab-toggle" aria-pressed={view === "return"} onClick={() => setView("return")}>
              수익률
            </button>
            <button type="button" className="lab-toggle" aria-pressed={view === "equity"} onClick={() => setView("equity")}>
              자산
            </button>
          </div>
        </div>
        <div className="mt-8">
          <EquityChart points={points} flows={bot.cash_flows} benchmark={bot.benchmark}
                       currency={bot.currency} view={view} />
        </div>
      </section>

      {/* ── Holdings ── */}
      <section className="mt-24" aria-labelledby="lab-holdings">
        <h2 id="lab-holdings" className="lab-h2">보유 종목</h2>
        <p className="mt-2 text-[var(--slate)]">
          {held}종목{cashPct === null ? "" : ` · 현금 ${Math.round(cashPct)}%`}. 종목을 누르면 90일 가격이랑 평단가를 볼 수 있어요.
        </p>
        <div className="mt-8">
          <HoldingsTable holdings={bot.holdings} equity={bot.equity} currency={bot.currency} />
        </div>
      </section>

      {/* ── Operations, folded ── */}
      <details className="group mt-20 border-y border-[var(--border)]">
        <summary className="flex items-center justify-between py-5 text-[var(--ink)]">
          <span className="text-[17px] font-medium">운영 상태</span>
          <span aria-hidden className="text-[12px] text-[var(--slate)] transition-transform group-open:rotate-90">▶</span>
        </summary>
        <dl className="grid gap-x-12 pb-6 sm:grid-cols-2">
          <Row k="계좌" v={name.venue ?? "모의(SIM)"} />
          <Row k="전략" v={name.strategy || bot.strategy} />
          <Row k="시장 · 통화" v={`${bot.market} · ${bot.currency ?? "USD"}`} />
          <Row k="총 체결" v={bot.fills_count !== null ? `${bot.fills_count}건` : "—"} />
          <Row k="최근 동작" v={bot.last_fill ?? "—"} />
          <Row k="마지막 거래" v={<span suppressHydrationWarning>{fmtAgoKo(seen, now)}</span>} />
          <Row k="마지막 동기화" v={<span suppressHydrationWarning>{fmtAgoKo(Date.parse(bot.updated_at), now)}</span>} />
          <Row k="봇 ID" v={<span className="tnum">{bot.id}</span>} />
        </dl>
      </details>

      <p className="mt-8 max-w-[720px] text-[13px] leading-[1.7] text-[var(--slate)]">
        투자 권유가 아니고, 지난 수익이 앞으로도 이어진다는 보장은 없어요. 실계좌(TOSS·REAL, KIS)와 모의
        계좌(KIS-MOCK, SIM)는 따로 보여주고, 합쳐서 계산하지 않습니다.
      </p>
    </>,
  );
}

function Figure({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className="border-b border-[var(--border)] py-5 pr-4 lg:border-b-0">
      <dt className="text-[13px] text-[var(--slate)]">{label}</dt>
      <dd className={cx("tnum mt-1 text-[26px] font-medium tracking-[-0.02em] text-[var(--ink)] sm:text-[28px]", tone)}>{value}</dd>
      {sub ? <dd className="mt-0.5 text-[13px] text-[var(--slate)]">{sub}</dd> : null}
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-t border-[var(--border)] py-3 first:border-t-0 sm:[&:nth-child(2)]:border-t-0">
      <dt className="shrink-0 text-[14px] text-[var(--slate)]">{k}</dt>
      <dd className="min-w-0 truncate text-[14px] text-[var(--ink)]">{v}</dd>
    </div>
  );
}

function useFleetFeed(initialBots: FleetBot[] | null, renderedAt: number) {
  const [bots, setBots] = useState<FleetBot[] | null>(initialBots);
  const [error, setError] = useState<string | null>(null);
  const [lastFetched, setLastFetched] = useState<number | null>(null);
  // Not `Date.now()` in render: an ISR page hydrating later would pick a different status than its HTML.
  const [now, setNow] = useState(renderedAt);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        // Server route, not the browser Supabase client: keeps the key server-side behind an edge cache.
        const res = await fetch("/api/market/quant-fleet");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: FleetBot[] = await res.json();
        if (cancelled) return;
        setBots(data ?? []);
        setError(null);
        setLastFetched(Date.now());
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) setNow(Date.now());
      }
    };
    load();

    const loadIfVisible = () => {
      if (!document.hidden) load();
    };
    const id = setInterval(loadIfVisible, REFRESH_MS);
    document.addEventListener("visibilitychange", loadIfVisible);
    return () => {
      cancelled = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", loadIfVisible);
    };
  }, []);

  return { bots, error, lastFetched, now };
}
