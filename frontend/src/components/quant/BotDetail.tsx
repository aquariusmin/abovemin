"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { EquityChart, type EquityView } from "@/components/quant/EquityChart";
import { HoldingsTable } from "@/components/quant/HoldingsTable";
import { Bar, FeedStale, Frame, Metric, Pill, RelativeTime, Section } from "@/components/quant/Panel";
import {
  flowsKnown, fmtAmount, fmtDateKst, fmtPct, fmtPts, fmtRelative, lastCycle, parseBotName,
  parseEquityCurve, staleness, versusBenchmark, type FleetBot,
} from "@/lib/quant";

const REFRESH_MS = 60_000;

export function BotDetail({
  botId,
  initialBot = null,
  renderedAt,
}: {
  botId: string;
  initialBot?: FleetBot | null;
  renderedAt: number;
}) {
  const [bot, setBot] = useState<FleetBot | null>(initialBot);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(initialBot !== null);
  const [lastFetched, setLastFetched] = useState<Date | null>(null);
  // Staleness is judged against the server's render time until the first poll, so the pill hydrates as rendered.
  const [now, setNow] = useState(renderedAt);
  const [view, setView] = useState<EquityView>("return");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/market/quant-fleet?id=${encodeURIComponent(botId)}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: FleetBot[] = await res.json();
        if (cancelled) return;
        setBot(data?.[0] ?? null);
        setError(null);
        setLastFetched(new Date());
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) {
          setLoaded(true);
          setNow(Date.now());
        }
      }
    };
    load();

    const id = setInterval(() => {
      if (!document.hidden) load();
    }, REFRESH_MS);
    const onVisible = () => {
      if (!document.hidden) load();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [botId]);

  const points = useMemo(
    () => (bot ? parseEquityCurve(bot.equity_curve) : []),
    [bot],
  );

  if (!loaded) {
    return (
      <Frame className="lab-prose p-4 text-[var(--lab-ink-3)]">
        <span aria-hidden className="pulse mr-1 inline-block h-2 w-2 bg-current align-middle" /> loading…
      </Frame>
    );
  }
  if (error && !bot) {
    return <Frame className="lab-prose p-4 text-[var(--lab-critical)]">FEED ERROR · {error}</Frame>;
  }
  if (!bot) {
    return (
      <Frame className="space-y-3 p-4">
        <div className="lab-prose text-[var(--lab-ink-2)]">
          no bot with id <span className="lab-mono text-[var(--lab-ink-1)]">{botId}</span>
        </div>
        <BackLink />
      </Frame>
    );
  }

  const name = parseBotName(bot.bot_name);
  const positive = (bot.pnl_pct ?? 0) >= 0;
  const day = bot.day_pnl_pct;
  const seen = lastCycle(points, bot.updated_at);
  const age = staleness(seen, now);
  const vs = versusBenchmark(bot);
  const known = flowsKnown(bot);
  const positionValue =
    bot.cash !== null && bot.cash !== undefined
      ? Math.max(0, bot.equity - bot.cash)
      : null;

  return (
    <div className="space-y-3">
      <BackLink />
      <Frame>
        {error ? (
          <FeedStale error={error} since={lastFetched ? fmtRelative(lastFetched.toISOString()) : null} />
        ) : null}
        <Section className="flex flex-wrap items-center gap-3 px-4 py-3">
          <h1 className="lab-mono text-[16px] font-medium tracking-[0.12em] text-[var(--lab-ink-1)]">{name.tag}</h1>
          <span className="lab-mono text-[12px] text-[var(--lab-ink-3)]">{name.strategy}</span>
          <Pill tone={name.venue ? (name.real ? "serious" : "neutral") : "neutral"}>
            {name.venue ?? "SIM"}
          </Pill>
          {name.halted ? (
            <Pill tone="critical" dot>halted · {name.haltKind}</Pill>
          ) : age === "live" ? (
            <Pill tone="good" dot>trading</Pill>
          ) : (
            <Pill tone="warning" dot>{age}</Pill>
          )}
          <span className="lab-label ml-auto hidden truncate sm:block">{bot.id}</span>
        </Section>

        {name.halted ? (
          <Section className="lab-prose border-l-2 border-l-[var(--lab-critical)] bg-[color-mix(in_srgb,var(--lab-critical)_5%,transparent)] px-4 py-3 text-[var(--lab-ink-2)]">
            <span className="lab-mono font-medium text-[var(--lab-critical)]">
              TRADING STOPPED ({name.haltKind})
            </span>{" "}
            — the bot is flat and still cycling.{" "}
            {name.haltKind === "daily"
              ? "A daily halt clears by itself at the next UTC midnight; nothing to do."
              : name.haltKind === "kill_switch"
                ? "Remove reports/STOP and it resumes on the next cycle."
                : "A terminal halt never self-clears — investigate, then delete the bot's *.risk.json."}
          </Section>
        ) : null}

        <Section className="lab-stats grid grid-cols-2 lg:grid-cols-5">
          <Metric label="equity" value={fmtAmount(bot.equity, bot.currency, 2)} />
          <Metric label="pnl" value={fmtPct(bot.pnl_pct)}
                  tone={positive ? "good" : "critical"} sub="vs initial equity" />
          {/* Neutral tone when null: no baseline is not a flat day. */}
          <Metric label="day" value={fmtPct(day)}
                  tone={day === null || day === undefined
                    ? "neutral"
                    : day >= 0 ? "good" : "critical"}
                  sub={day === null || day === undefined
                    ? "no baseline — bot not cycling"
                    : "since the previous cycle"} />
          {/* Spread in points, not a ratio: both sides are returns over the same window. */}
          <Metric label={vs ? `vs ${vs.label}` : "vs index"} value={fmtPts(vs ? vs.bot - vs.index : null)}
                  tone={vs ? (vs.bot >= vs.index ? "good" : "critical") : "neutral"}
                  sub={vs
                    ? `${fmtPct(vs.bot, 1)} vs ${fmtPct(vs.index, 1)} since ${fmtDateKst(vs.since)}`
                    : known ? "index not synced yet" : "deposits not synced yet"} />
          <Metric label="cash" value={fmtAmount(bot.cash, bot.currency, 2)}
                  sub={[
                    bot.position_pct === null ? null : `${Math.round(bot.position_pct)}% invested`,
                    positionValue !== null ? `${fmtAmount(positionValue, bot.currency, 0)} deployed` : null,
                  ].filter(Boolean).join(" · ") || undefined} />
        </Section>

        <Section>
          <Bar title={view === "return" ? "return vs index" : "account equity"}
               right={<ViewToggle view={view} onChange={setView} />} />
          <div className="p-4">
            {view === "return" && !known ? (
              <p className="lab-prose mb-3 text-[var(--lab-ink-3)]">
                Deposits are not synced yet, so this still counts them as return.
              </p>
            ) : null}
            <EquityChart points={points} flows={bot.cash_flows} benchmark={bot.benchmark}
                         positive={positive} currency={bot.currency} view={view} />
          </div>
        </Section>

        {/* minmax(0,…): a wide table must scroll inside its column, not widen the grid past the pane. */}
        <Section className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 border-b border-[var(--lab-border)] lg:border-b-0 lg:border-r">
            <Bar title="holdings"
                 right={<span className="lab-label">
                   {bot.holdings ? Object.keys(bot.holdings).length : 0} symbols
                 </span>} />
            <HoldingsTable holdings={bot.holdings} equity={bot.equity} currency={bot.currency} />
          </div>
          <div>
            <Bar title="telemetry" />
            <div className="divide-y divide-[var(--lab-border)]">
              <KV k="strategy" v={bot.strategy} />
              <KV k="market" v={`${bot.market} · ${bot.currency ?? "USD"}`} />
              <KV k="total fills" v={bot.fills_count !== null ? String(bot.fills_count) : "—"} />
              <KV k="last action" v={bot.last_fill ?? "—"} />
              {/* Server-rendered, so these have to survive hydration — see `RelativeTime`. */}
              <KV k="last cycle" v={<RelativeTime>{fmtRelative(new Date(seen).toISOString())}</RelativeTime>} />
              <KV k="row synced" v={<RelativeTime>{fmtRelative(bot.updated_at)}</RelativeTime>} />
            </div>
          </div>
        </Section>
      </Frame>
    </div>
  );
}

function ViewToggle({ view, onChange }: { view: EquityView; onChange: (v: EquityView) => void }) {
  const options: Array<[EquityView, string]> = [["return", "return"], ["equity", "equity $"]];
  return (
    <span role="group" aria-label="chart" className="flex gap-1">
      {options.map(([v, label]) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === v}
          onClick={() => onChange(v)}
          className={
            "lab-pill tnum " +
            (view === v
              ? "border-[var(--lab-good)]/45 bg-[var(--lab-accent-wash)] text-[var(--lab-good)]"
              : "text-[var(--lab-ink-2)] hover:text-[var(--lab-ink-1)]")
          }
        >
          {label}
        </button>
      ))}
    </span>
  );
}

function BackLink() {
  return (
    <Link href="/lab"
          className="link-underline inline-flex items-center gap-1.5 text-[12px] text-[var(--lab-ink-3)] transition-colors hover:text-[var(--lab-accent)]">
      ← fleet
    </Link>
  );
}

function KV({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-4 py-2">
      <span className="lab-label shrink-0">{k}</span>
      <span className="truncate text-[12px] tnum text-[var(--lab-ink-1)]">{v}</span>
    </div>
  );
}
