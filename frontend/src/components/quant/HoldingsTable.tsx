"use client";

import { Fragment, useState } from "react";
import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

import { cx } from "@/components/quant/Panel";
import { LAB_AXIS, LAB_GRID, LAB_TOOLTIP } from "@/components/quant/theme";
import { palette } from "@/lib/palette";
import type { Holding } from "@/lib/quant";
import { fmtAmount, fmtPct, vsCost } from "@/lib/quant";

type Col = { label: string; align: "left" | "right"; hide?: string };

// Phones keep what answers "how is this position doing": name, price, vs cost, weight. The row opens the chart.
const COLUMNS: Col[] = [
  { label: "종목", align: "left" },
  { label: "90일", align: "left", hide: "hidden sm:table-cell" },
  { label: "수량", align: "right", hide: "hidden lg:table-cell" },
  { label: "평단가", align: "right", hide: "hidden md:table-cell" },
  { label: "현재가", align: "right" },
  { label: "평단 대비", align: "right" },
  { label: "평가액", align: "right", hide: "hidden md:table-cell" },
  { label: "비중", align: "right" },
];

export const signTone = (n: number | null | undefined) =>
  n === null || n === undefined ? "text-[var(--slate)]" : n >= 0 ? "text-[var(--lab-good)]" : "text-[var(--lab-critical)]";

export function HoldingsTable({
  holdings,
  equity,
  currency,
}: {
  holdings: Record<string, Holding> | null;
  equity: number;
  currency: string | null;
}) {
  const [open, setOpen] = useState<string | null>(null);

  if (!holdings || Object.keys(holdings).length === 0) {
    return <p className="border-t border-[var(--border)] py-6 text-[var(--slate)]">보유 종목 없음 · 전부 현금</p>;
  }
  const rows = Object.entries(holdings)
    .map(([symbol, h]) => ({ symbol, h }))
    .sort((a, b) => (b.h.value ?? 0) - (a.h.value ?? 0));

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[15px]">
        <thead>
          <tr className="border-b border-[var(--border)]">
            {COLUMNS.map((c) => (
              <th key={c.label}
                  className={cx("py-3 pr-4 text-[13px] font-normal text-[var(--slate)] last:pr-0",
                    c.align === "left" ? "text-left" : "text-right", c.hide)}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ symbol, h }) => {
            const w = h.value !== null && equity > 0 ? (h.value / equity) * 100 : null;
            const gain = vsCost(h);
            const history = h.history ?? [];
            const expandable = history.length >= 2;
            const isOpen = open === symbol;
            const toggle = () => setOpen(isOpen ? null : symbol);
            return (
              <Fragment key={symbol}>
                <tr
                  className={cx(
                    "border-b border-[var(--border)] transition-colors",
                    expandable && "cursor-pointer hover:bg-[var(--surface)]",
                    isOpen && "bg-[var(--surface)]",
                  )}
                  onClick={expandable ? toggle : undefined}
                >
                  <td className="py-3.5 pr-4">
                    {expandable ? (
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-label={`${symbol} 가격 차트 ${isOpen ? "닫기" : "열기"}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggle();
                        }}
                        className="inline-flex items-center gap-2 font-medium text-[var(--ink)]"
                      >
                        <span aria-hidden className={cx("text-[10px] text-[var(--slate)] transition-transform", isOpen && "rotate-90")}>▶</span>
                        {symbol}
                      </button>
                    ) : (
                      <span className="pl-[18px] font-medium text-[var(--ink)]">{symbol}</span>
                    )}
                  </td>
                  <td className="hidden py-3.5 pr-4 sm:table-cell">
                    <PriceSparkline history={history} avg={h.avg ?? null} />
                  </td>
                  <td className="tnum hidden py-3.5 pr-4 text-right lg:table-cell">
                    {h.qty.toLocaleString("en-US", { maximumFractionDigits: 4 })}
                  </td>
                  <td className="tnum hidden py-3.5 pr-4 text-right text-[var(--slate)] md:table-cell">
                    {fmtAmount(h.avg ?? null, currency, 2)}
                  </td>
                  <td className="tnum py-3.5 pr-4 text-right text-[var(--ink)]">{fmtAmount(h.mark, currency, 2)}</td>
                  <td className={cx("tnum py-3.5 pr-4 text-right", signTone(gain))}>{fmtPct(gain, 1)}</td>
                  <td className="tnum hidden py-3.5 pr-4 text-right md:table-cell">{fmtAmount(h.value, currency, 2)}</td>
                  <td className="py-3.5 text-right">
                    {w !== null ? (
                      <span className="flex items-center justify-end gap-3">
                        <span className="hidden h-1 w-16 shrink-0 overflow-hidden rounded-full bg-[var(--border)] sm:block" aria-hidden>
                          <span className="block h-full rounded-full bg-[var(--primary)]" style={{ width: `${Math.min(100, w)}%` }} />
                        </span>
                        <span className="tnum w-12">{w.toFixed(1)}%</span>
                      </span>
                    ) : (
                      <span className="text-[var(--slate)]">—</span>
                    )}
                  </td>
                </tr>
                {isOpen ? (
                  <tr className="border-b border-[var(--border)] bg-[var(--surface)]">
                    <td colSpan={COLUMNS.length} className="px-1 pb-6 pt-2 sm:px-4">
                      <HoldingChart symbol={symbol} holding={h} currency={currency} />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Price, not P&L: brand ink. The colour lives in the "평단 대비" figure beside it. */
function PriceSparkline({ history, avg }: { history: [string, number][]; avg: number | null }) {
  if (history.length < 2) return <span className="text-[var(--slate)]">—</span>;
  const data = history.map(([d, c]) => ({ d, c }));
  return (
    <div className="h-5 w-24">
      {/* Fixed size, no ResponsiveContainer: the cell is display:none on phones and would measure 0×0. */}
      <AreaChart width={96} height={20} data={data} margin={{ top: 1, right: 0, bottom: 1, left: 0 }}>
        <YAxis hide domain={["dataMin", "dataMax"]} />
        {avg ? <ReferenceLine y={avg} stroke={palette.mutedForeground} strokeDasharray="2 2" strokeWidth={1} ifOverflow="hidden" /> : null}
        <Area type="monotone" dataKey="c" stroke={palette.forest} strokeWidth={1.25}
              fill={palette.forest} fillOpacity={0.08} isAnimationActive={false} dot={false} />
      </AreaChart>
    </div>
  );
}

function HoldingChart({ symbol, holding, currency }: { symbol: string; holding: Holding; currency: string | null }) {
  const history = holding.history ?? [];
  const data = history.map(([d, c]) => ({ d, c }));
  const first = history[0]?.[1];
  const last = history.at(-1)?.[1];
  const change = first && last ? (last / first - 1) * 100 : null;
  const avg = holding.avg ?? null;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-[13px] text-[var(--slate)]">
        <span>
          {history[0]?.[0]} ~ {history.at(-1)?.[0]}{" "}
          <span className={cx("tnum", signTone(change))}>{fmtPct(change, 1)}</span>
        </span>
        {avg ? (
          <span className="flex items-center gap-2">
            <svg width="18" height="4" aria-hidden>
              <line x1="0" y1="2" x2="18" y2="2" stroke={palette.mutedForeground} strokeWidth="1.5" strokeDasharray="4 4" />
            </svg>
            평단가 {fmtAmount(avg, currency, 2)}
          </span>
        ) : null}
      </div>
      <div className="h-48 w-full">
        <ResponsiveContainer initialDimension={{ width: 640, height: 192 }}>
          <LineChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={LAB_GRID} vertical={false} />
            <XAxis dataKey="d" {...LAB_AXIS} minTickGap={40} tickFormatter={(d: string) => d.slice(5).replace("-", "/")} />
            <YAxis {...LAB_AXIS} width={64}
                   domain={[(min: number) => Math.min(min, avg ?? min), (max: number) => Math.max(max, avg ?? max)]}
                   tickFormatter={(v: number) => fmtAmount(v, currency, 0)} />
            {avg ? <ReferenceLine y={avg} stroke={palette.mutedForeground} strokeDasharray="4 4" strokeWidth={1.5} /> : null}
            <Tooltip
              contentStyle={LAB_TOOLTIP}
              cursor={{ stroke: palette.mutedForeground, strokeWidth: 1 }}
              formatter={(v) => [fmtAmount(Number(v), currency, 2), `${symbol} 종가`]}
            />
            <Line type="monotone" dataKey="c" stroke={palette.forest} strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
