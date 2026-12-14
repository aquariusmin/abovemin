"use client";

import { useMemo } from "react";
import {
  CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";

import { LegendKey } from "@/components/quant/EquityChart";
import {
  benchmarkReturns, dayTicks, flowsKnown, fmtDateKst, fmtDayKst, fmtPct, parseBotName, parseEquityCurve,
  timeWeightedReturns, type FleetBot,
} from "@/lib/quant";
import { LAB_AXIS, LAB_GRID, LAB_INK, LAB_TOOLTIP } from "@/components/quant/theme";

/**
 * Each bot's time-weighted return from its own first point: funding differs and deposits are not performance,
 * and two y-scales would invent a correlation. Each distinct index the fleet trades against is drawn dashed.
 */
export function FleetEquityChart({
  bots,
  colors,
}: {
  bots: FleetBot[];
  colors: Map<string, string>;
}) {
  const { data, series, indexes, omitted, ticks, rawEquity } = useMemo(() => {
    const all = bots
      .map((b) => {
        const points = parseEquityCurve(b.equity_curve);
        return { bot: b, points, returns: timeWeightedReturns(points, b.cash_flows) };
      })
      .filter((x) => x.points.length >= 2);
    // Only bots that own a colour are plotted; the unpainted count is shown under the chart, never cycled.
    const perBot = all.filter((x) => colors.has(x.bot.id));
    const omitted = all.length - perBot.length;

    const stamps = Array.from(
      new Set(perBot.flatMap((b) => b.points.map((p) => p.ts))),
    ).sort((a, z) => a - z);

    // One line per index symbol, rebased at the first point of the earliest bot measured against it.
    const indexes = new Map<string, { key: string; label: string; values: (number | null)[] }>();
    for (const b of perBot) {
      const bm = b.bot.benchmark;
      if (!bm || indexes.has(bm.symbol)) continue;
      const users = perBot.filter((x) => x.bot.benchmark?.symbol === bm.symbol);
      const start = Math.min(...users.map((x) => x.points[0].ts));
      // `stamps` is sorted, so the window is a suffix of it.
      const from = stamps.findIndex((ts) => ts >= start);
      const values = [...stamps.slice(0, from).map(() => null), ...benchmarkReturns(stamps.slice(from), bm.closes)];
      if (values.some((v) => v !== null)) {
        indexes.set(bm.symbol, { key: `idx:${bm.symbol}`, label: bm.label, values });
      }
    }

    const rows = stamps.map((ts, si) => {
      const point: Record<string, number> = { ts };
      for (const b of perBot) {
        let v: number | undefined;
        for (const r of b.returns) {
          if (r.ts > ts) break;
          v = r.ret;
        }
        if (v !== undefined) point[b.bot.id] = v;
      }
      for (const idx of indexes.values()) {
        const v = idx.values[si];
        if (v !== null) point[idx.key] = v;
      }
      return point;
    });

    // Tags repeat across legacy rows, so disambiguate from the strategy's tail, where the parameters differ.
    const tags = perBot.map((b) => parseBotName(b.bot.bot_name));
    const dupes = new Set(
      tags.map((t) => t.tag).filter((t, i, a) => a.indexOf(t) !== i),
    );
    const tail = (v: string, n = 14) => (v.length > n ? `…${v.slice(-n)}` : v);
    const labels = perBot.map((b, i) =>
      dupes.has(tags[i].tag)
        ? `${tags[i].tag} ${tail(tags[i].strategy || b.bot.id)}`
        : tags[i].tag,
    );
    labels.forEach((l, i) => {
      if (labels.indexOf(l) !== i) labels[i] = `${l} ${tail(perBot[i].bot.id, 6)}`;
    });

    return {
      data: rows,
      omitted,
      rawEquity: perBot.some((b) => !flowsKnown(b.bot)),
      indexes: [...indexes.values()].map(({ key, label }) => ({ key, label })),
      ticks: dayTicks(stamps),
      series: perBot.map((b, i) => ({
        id: b.bot.id,
        label: labels[i],
        color: colors.get(b.bot.id) as string,
      })),
    };
  }, [bots, colors]);

  if (series.length === 0) {
    return (
      <div className="lab-prose grid h-56 place-items-center text-[var(--lab-ink-3)]">
        No equity history yet.
      </div>
    );
  }

  return (
    <div>
      {/* A legend is always present for >= 2 series, so identity never rests on
          colour alone. */}
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1">
        {series.map((s) => <LegendKey key={s.id} color={s.color} label={s.label} />)}
        {indexes.map((i) => <LegendKey key={i.key} color={LAB_INK.muted} dashed label={i.label} />)}
        <span className="lab-label ml-auto">
          {omitted > 0 ? `${omitted} not plotted · ` : ""}
          {rawEquity ? "raw equity · deposits not separated" : "time-weighted · deposits excluded"} · KST
        </span>
      </div>
      <div className="h-56 w-full">
        {/* 높이는 위의 `h-56`(224px)과 같아야 한다 — 기본값 -1로 측정하면 recharts가 경고를 찍는다. */}
        <ResponsiveContainer initialDimension={{ width: 640, height: 224 }}>
          <LineChart data={data} margin={{ top: 4, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={LAB_GRID} vertical={false} />
            <XAxis dataKey="ts" ticks={ticks} tickFormatter={fmtDateKst} {...LAB_AXIS} minTickGap={32} />
            <YAxis {...LAB_AXIS} width={48} domain={["auto", "auto"]}
                   tickFormatter={(v: number) => `${v.toFixed(0)}%`} />
            <ReferenceLine y={0} stroke={LAB_INK.muted} strokeWidth={1} />
            <Tooltip
              contentStyle={LAB_TOOLTIP}
              cursor={{ stroke: LAB_INK.muted, strokeWidth: 1 }}
              labelFormatter={(l) => `${fmtDayKst(Number(l))} KST`}
              formatter={(value, name) => [
                fmtPct(Number(value), 1),
                series.find((s) => s.id === name)?.label
                  ?? indexes.find((i) => i.key === name)?.label
                  ?? String(name),
              ]}
            />
            {indexes.map((i) => (
              <Line key={i.key} type="monotone" dataKey={i.key} stroke={LAB_INK.muted} strokeWidth={1.5}
                    strokeDasharray="4 3" dot={false} isAnimationActive={false} connectNulls />
            ))}
            {series.map((s) => (
              <Line key={s.id} type="monotone" dataKey={s.id} stroke={s.color}
                    strokeWidth={2} dot={false} isAnimationActive={false} connectNulls />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
