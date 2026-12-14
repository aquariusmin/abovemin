"use client";

import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";

import {
  benchmarkReturns, dayTicks, drawdowns, fmtAmount, fmtDateKst, fmtDayKst, fmtPct,
  timeWeightedReturns, type Benchmark, type CashFlow, type EquityPoint,
} from "@/lib/quant";
import { LAB_AXIS, LAB_GRID, LAB_TOOLTIP } from "@/components/quant/theme";
import { palette, trend } from "@/lib/palette";

export type EquityView = "return" | "equity";

const BOT = palette.forest;
const INDEX = palette.mutedForeground;

/**
 * Two stacked panes, not a dual axis: currency and percent don't share a scale.
 * "return" is time-weighted (deposits out) beside the index; "equity" is the raw account, deposits included.
 * Line colour is identity (brand ink), never good/bad — the signed figures carry that.
 */
export function EquityChart({
  points,
  flows,
  benchmark,
  currency,
  view,
}: {
  points: EquityPoint[];
  flows: CashFlow[] | null | undefined;
  benchmark: Benchmark | null | undefined;
  currency: string | null;
  view: EquityView;
}) {
  if (points.length < 2) {
    return <p className="py-16 text-center text-[var(--slate)]">아직 그릴 기록이 부족합니다.</p>;
  }

  const returns = timeWeightedReturns(points, flows);
  const index = benchmarkReturns(points.map((p) => p.ts), benchmark?.closes);
  const hasIndex = index.some((v) => v !== null);
  const rows = points.map((p, i) => ({ ts: p.ts, equity: p.equity, ret: returns[i].ret, index: index[i] }));
  const dd = drawdowns(returns);
  const ticks = dayTicks(points.map((p) => p.ts));
  const indexLabel = benchmark?.label ?? "지수";
  const botLabel = Array.isArray(flows) ? "봇 (입출금 제외)" : "봇 (입출금 포함)";

  return (
    <div>
      {view === "return" ? (
        <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-[var(--slate)]">
          <LegendKey color={BOT} label={botLabel} />
          {hasIndex ? <LegendKey color={INDEX} dashed label={indexLabel} /> : <span>지수 데이터는 아직 없습니다</span>}
        </div>
      ) : null}
      <div className="h-64 w-full sm:h-72">
        <ResponsiveContainer initialDimension={{ width: 640, height: 288 }}>
          {view === "return" ? (
            <LineChart data={rows} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={LAB_GRID} vertical={false} />
              <XAxis dataKey="ts" ticks={ticks} tickFormatter={fmtDateKst} {...LAB_AXIS} minTickGap={32} />
              <YAxis {...LAB_AXIS} width={52} domain={["auto", "auto"]}
                     tickFormatter={(v: number) => `${v.toFixed(0)}%`} />
              <ReferenceLine y={0} stroke={palette.border} strokeWidth={1.5} />
              <Tooltip
                contentStyle={LAB_TOOLTIP}
                cursor={{ stroke: INDEX, strokeWidth: 1 }}
                labelFormatter={(l) => fmtDayKst(Number(l))}
                formatter={(v, name) => [fmtPct(Number(v)), name === "ret" ? "봇" : indexLabel]}
              />
              {hasIndex ? (
                <Line type="monotone" dataKey="index" stroke={INDEX} strokeWidth={1.5}
                      strokeDasharray="4 4" dot={false} isAnimationActive={false} connectNulls />
              ) : null}
              <Line type="monotone" dataKey="ret" stroke={BOT} strokeWidth={2.25}
                    dot={false} isAnimationActive={false} />
            </LineChart>
          ) : (
            <AreaChart data={rows} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="labEqFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={BOT} stopOpacity={0.18} />
                  <stop offset="100%" stopColor={BOT} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={LAB_GRID} vertical={false} />
              <XAxis dataKey="ts" ticks={ticks} tickFormatter={fmtDateKst} {...LAB_AXIS} minTickGap={32} />
              <YAxis {...LAB_AXIS} width={64} domain={["auto", "auto"]}
                     tickFormatter={(v: number) => fmtAmount(v, currency, 0)} />
              <Tooltip
                contentStyle={LAB_TOOLTIP}
                cursor={{ stroke: INDEX, strokeWidth: 1 }}
                labelFormatter={(l) => fmtDayKst(Number(l))}
                formatter={(v) => [fmtAmount(Number(v), currency, 2), "자산"]}
              />
              <Area type="monotone" dataKey="equity" stroke={BOT} strokeWidth={2.25}
                    fill="url(#labEqFill)" dot={false} isAnimationActive={false} />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>

      <p className="mt-6 text-[13px] text-[var(--slate)]">고점 대비 하락</p>
      <div className="mt-1 h-20 w-full">
        <ResponsiveContainer initialDimension={{ width: 640, height: 80 }}>
          <AreaChart data={dd} margin={{ top: 2, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={LAB_GRID} vertical={false} />
            <XAxis dataKey="ts" hide />
            <YAxis {...LAB_AXIS} width={view === "return" ? 52 : 64} domain={["auto", 0]}
                   tickFormatter={(v: number) => `${v.toFixed(0)}%`} />
            <Tooltip
              contentStyle={LAB_TOOLTIP}
              cursor={{ stroke: INDEX, strokeWidth: 1 }}
              labelFormatter={(l) => fmtDayKst(Number(l))}
              formatter={(v) => [`${Number(v).toFixed(2)}%`, "고점 대비"]}
            />
            <Area type="monotone" dataKey="dd" stroke={trend.down} strokeWidth={1.5}
                  fill={trend.down} fillOpacity={0.18} dot={false} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function LegendKey({ color, label, dashed = false }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <svg width="18" height="4" aria-hidden className="shrink-0">
        <line x1="0" y1="2" x2="18" y2="2" stroke={color} strokeWidth="2" strokeDasharray={dashed ? "4 4" : undefined} />
      </svg>
      {label}
    </span>
  );
}
