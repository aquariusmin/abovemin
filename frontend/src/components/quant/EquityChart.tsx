"use client";

import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";

import {
  benchmarkReturns, dayTicks, drawdowns, fmtAmount, fmtDateKst, fmtDateTimeKst, fmtDayKst, fmtPct,
  timeWeightedReturns, type Benchmark, type CashFlow, type EquityPoint,
} from "@/lib/quant";
import { LAB_AXIS, LAB_GRID, LAB_INK, LAB_STATUS, LAB_TOOLTIP } from "@/components/quant/theme";

export type EquityView = "return" | "equity";

/**
 * Two stacked panes, not a dual axis: currency and percent don't share a scale.
 * "return" is time-weighted (deposits out) beside the index; "equity" is the raw account, deposits included.
 */
export function EquityChart({
  points,
  flows,
  benchmark,
  positive,
  currency,
  view,
}: {
  points: EquityPoint[];
  flows: CashFlow[] | null | undefined;
  benchmark: Benchmark | null | undefined;
  positive: boolean;
  currency: string | null;
  view: EquityView;
}) {
  if (points.length < 2) {
    return (
      <div className="lab-prose grid h-64 place-items-center text-[var(--lab-ink-3)]">
        Not enough equity history yet.
      </div>
    );
  }

  const returns = timeWeightedReturns(points, flows);
  const index = benchmarkReturns(points.map((p) => p.ts), benchmark?.closes);
  const hasIndex = index.some((v) => v !== null);
  const rows = points.map((p, i) => ({ ts: p.ts, equity: p.equity, ret: returns[i].ret, index: index[i] }));
  const dd = drawdowns(returns);

  // Status tokens, not a series colour; the signed figure beside the chart keeps it from being colour-alone.
  const stroke = positive ? LAB_STATUS.good : LAB_STATUS.critical;
  const ticks = dayTicks(points.map((p) => p.ts));
  const indexLabel = benchmark?.label ?? "index";

  return (
    <div className="space-y-1">
      {view === "return" ? (
        <div className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 px-1">
          <LegendKey color={stroke} label={Array.isArray(flows) ? "bot · time-weighted" : "bot · raw equity"} />
          {hasIndex ? <LegendKey color={LAB_INK.muted} dashed label={indexLabel} /> : null}
          {!hasIndex ? <span className="lab-label">index not synced yet</span> : null}
        </div>
      ) : null}
      <div className="h-52 w-full">
        {/* 높이는 위의 `h-52`(208px)와 같아야 한다 — 기본값 -1로 측정하면 recharts가 경고를 찍는다. */}
        <ResponsiveContainer initialDimension={{ width: 640, height: 208 }}>
          {view === "return" ? (
            <LineChart data={rows} margin={{ top: 6, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={LAB_GRID} vertical={false} />
              <XAxis dataKey="ts" ticks={ticks} tickFormatter={fmtDateKst} {...LAB_AXIS} minTickGap={32} />
              <YAxis {...LAB_AXIS} width={64} domain={["auto", "auto"]}
                     tickFormatter={(v: number) => `${v.toFixed(0)}%`} />
              <ReferenceLine y={0} stroke={LAB_INK.muted} strokeWidth={1} />
              <Tooltip
                contentStyle={LAB_TOOLTIP}
                cursor={{ stroke: LAB_INK.muted, strokeWidth: 1 }}
                labelFormatter={(l) => `${fmtDayKst(Number(l))} KST`}
                formatter={(v, name) => [fmtPct(Number(v)), name === "ret" ? "bot" : indexLabel]}
              />
              {hasIndex ? (
                <Line type="monotone" dataKey="index" stroke={LAB_INK.muted} strokeWidth={1.5}
                      strokeDasharray="4 3" dot={false} isAnimationActive={false} connectNulls />
              ) : null}
              <Line type="monotone" dataKey="ret" stroke={stroke} strokeWidth={2}
                    dot={false} isAnimationActive={false} />
            </LineChart>
          ) : (
            <AreaChart data={rows} margin={{ top: 6, right: 12, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="labEqFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={stroke} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={stroke} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={LAB_GRID} vertical={false} />
              <XAxis dataKey="ts" ticks={ticks} tickFormatter={fmtDateKst} {...LAB_AXIS} minTickGap={32} />
              <YAxis {...LAB_AXIS} width={64} domain={["auto", "auto"]}
                     tickFormatter={(v: number) => fmtAmount(v, currency, 0)} />
              <Tooltip
                contentStyle={LAB_TOOLTIP}
                cursor={{ stroke: LAB_INK.muted, strokeWidth: 1 }}
                labelFormatter={(l) => `${fmtDateTimeKst(Number(l))} KST`}
                formatter={(v) => [fmtAmount(Number(v), currency, 2), "equity"]}
              />
              <Area type="monotone" dataKey="equity" stroke={stroke} strokeWidth={2}
                    fill="url(#labEqFill)" dot={false} isAnimationActive={false} />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>

      <div className="lab-label px-1 pt-1">drawdown from peak · time-weighted</div>
      <div className="h-20 w-full">
        <ResponsiveContainer initialDimension={{ width: 640, height: 80 }}>
          <AreaChart data={dd} margin={{ top: 2, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={LAB_GRID} vertical={false} />
            <XAxis dataKey="ts" hide />
            <YAxis {...LAB_AXIS} width={64} domain={["auto", 0]}
                   tickFormatter={(v: number) => `${v.toFixed(0)}%`} />
            <ReferenceLine y={0} stroke={LAB_INK.muted} strokeWidth={1} />
            <Tooltip
              contentStyle={LAB_TOOLTIP}
              cursor={{ stroke: LAB_INK.muted, strokeWidth: 1 }}
              labelFormatter={(l) => `${fmtDayKst(Number(l))} KST`}
              formatter={(v) => [`${Number(v).toFixed(2)}%`, "drawdown"]}
            />
            <Area type="monotone" dataKey="dd" stroke={LAB_STATUS.critical} strokeWidth={1.5}
                  fill={LAB_STATUS.critical} fillOpacity={0.14} dot={false} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function LegendKey({ color, label, dashed = false }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <svg width="14" height="4" aria-hidden className="shrink-0">
        <line x1="0" y1="2" x2="14" y2="2" stroke={color} strokeWidth="2" strokeDasharray={dashed ? "4 3" : undefined} />
      </svg>
      <span className="lab-mono text-[11px] tracking-wide text-[var(--lab-ink-2)]">{label}</span>
    </span>
  );
}
