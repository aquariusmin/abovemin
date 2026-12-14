"use client";

import { Fragment, useState } from "react";
import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

import { cx } from "@/components/quant/Panel";
import { LAB_AXIS, LAB_GRID, LAB_INK, LAB_STATUS, LAB_TOOLTIP } from "@/components/quant/theme";
import type { Holding } from "@/lib/quant";
import { fmtAmount, fmtPct, vsCost } from "@/lib/quant";

type Col = { label: string; align: "left" | "right"; hide?: string };

// Phones keep what answers "how is this position doing": name, mark, vs cost, weight. The row opens the chart.
const COLUMNS: Col[] = [
  { label: "symbol", align: "left" },
  { label: "90d", align: "left", hide: "hidden sm:table-cell" },
  { label: "qty", align: "right", hide: "hidden lg:table-cell" },
  { label: "avg cost", align: "right", hide: "hidden md:table-cell" },
  { label: "mark", align: "right" },
  { label: "vs cost", align: "right" },
  { label: "value", align: "right", hide: "hidden md:table-cell" },
  { label: "weight", align: "right" },
];

const tone = (n: number | null) =>
  n === null ? "text-[var(--lab-ink-3)]" : n >= 0 ? "text-[var(--lab-good)]" : "text-[var(--lab-critical)]";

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
    return (
      <div className="lab-prose px-4 py-5 text-[var(--lab-ink-3)]">FLAT · no open positions</div>
    );
  }
  const rows = Object.entries(holdings)
    .map(([symbol, h]) => ({ symbol, h }))
    .sort((a, b) => (b.h.value ?? 0) - (a.h.value ?? 0));

  return (
    <div className="lab-scroll overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className="glass-inset border-b border-[var(--lab-border)]">
            {COLUMNS.map((c) => (
              <th key={c.label}
                  className={cx("px-3 py-2 font-normal", c.align === "left" ? "text-left" : "text-right", c.hide)}>
                <span className="lab-label">{c.label}</span>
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
            return (
              <Fragment key={symbol}>
                <tr
                  className={cx(
                    "row-hover border-b border-[var(--lab-border)]",
                    expandable && "cursor-pointer",
                    isOpen && "bg-[var(--lab-accent-wash)]",
                  )}
                  onClick={expandable ? () => setOpen(isOpen ? null : symbol) : undefined}
                >
                  <td className="px-3 py-2">
                    {expandable ? (
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-label={`${symbol} price chart`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpen(isOpen ? null : symbol);
                        }}
                        className="inline-flex items-center gap-1.5 font-medium text-[var(--lab-ink-1)]"
                      >
                        <span aria-hidden className={cx("text-[10px] text-[var(--lab-ink-3)] transition-transform", isOpen && "rotate-90")}>▸</span>
                        {symbol}
                      </button>
                    ) : (
                      <span className="pl-[18px] font-medium text-[var(--lab-ink-1)]">{symbol}</span>
                    )}
                  </td>
                  <td className="hidden px-3 py-2 sm:table-cell">
                    <PriceSparkline history={history} avg={h.avg ?? null} />
                  </td>
                  <td className="hidden px-3 py-2 text-right tnum text-[var(--lab-ink-1)] lg:table-cell">
                    {h.qty.toLocaleString("en-US", { maximumFractionDigits: 6 })}
                  </td>
                  <td className="hidden px-3 py-2 text-right tnum text-[var(--lab-ink-2)] md:table-cell">
                    {fmtAmount(h.avg ?? null, currency, 2)}
                  </td>
                  <td className="px-3 py-2 text-right tnum text-[var(--lab-ink-1)]">
                    {fmtAmount(h.mark, currency, 2)}
                  </td>
                  <td className={cx("px-3 py-2 text-right tnum", tone(gain))}>{fmtPct(gain, 1)}</td>
                  <td className="hidden px-3 py-2 text-right tnum text-[var(--lab-ink-1)] md:table-cell">
                    {fmtAmount(h.value, currency, 2)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {w !== null ? (
                      <span className="flex items-center justify-end gap-2">
                        <span className="hidden h-[3px] w-14 shrink-0 sm:block" style={{ background: "var(--lab-grid)" }} aria-hidden>
                          <span className="block h-full"
                                style={{ width: `${Math.min(100, w)}%`, background: LAB_INK.secondary }} />
                        </span>
                        <span className="w-11 tnum text-[var(--lab-ink-2)]">{w.toFixed(1)}%</span>
                      </span>
                    ) : (
                      <span className="text-[var(--lab-ink-3)]">—</span>
                    )}
                  </td>
                </tr>
                {isOpen ? (
                  <tr className="border-b border-[var(--lab-border)]">
                    <td colSpan={COLUMNS.length} className="px-3 pb-4 pt-3">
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

/** Price, not P&L: neutral ink. The colour lives in the "vs cost" figure beside it. */
function PriceSparkline({ history, avg }: { history: [string, number][]; avg: number | null }) {
  if (history.length < 2) return <span className="text-[12px] text-[var(--lab-ink-3)]">—</span>;
  const data = history.map(([d, c]) => ({ d, c }));
  return (
    <div className="h-[18px] w-20">
      {/* Fixed size, no ResponsiveContainer: the cell is display:none on phones and would measure 0×0. */}
      <AreaChart width={80} height={18} data={data} margin={{ top: 1, right: 0, bottom: 1, left: 0 }}>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          {avg ? <ReferenceLine y={avg} stroke={LAB_INK.muted} strokeDasharray="2 2" strokeWidth={1} ifOverflow="hidden" /> : null}
          <Area type="monotone" dataKey="c" stroke={LAB_INK.secondary} strokeWidth={1.25}
                fill={LAB_INK.secondary} fillOpacity={0.08} isAnimationActive={false} dot={false} />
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
  const stroke = change === null || change >= 0 ? LAB_STATUS.good : LAB_STATUS.critical;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="lab-mono text-[13px] font-medium text-[var(--lab-ink-1)]">{symbol}</span>
        <span className="text-[12px] text-[var(--lab-ink-2)]">
          {history[0]?.[0]} → {history.at(-1)?.[0]}{" "}
          <span className={cx("tnum", tone(change))}>{fmtPct(change, 1)}</span>
        </span>
        {avg ? (
          <span className="flex items-center gap-1.5 text-[12px] text-[var(--lab-ink-2)]">
            <svg width="14" height="4" aria-hidden><line x1="0" y1="2" x2="14" y2="2" stroke={LAB_INK.muted} strokeWidth="1.5" strokeDasharray="4 3" /></svg>
            avg cost {fmtAmount(avg, currency, 2)}
          </span>
        ) : null}
      </div>
      <div className="h-44 w-full">
        <ResponsiveContainer initialDimension={{ width: 640, height: 176 }}>
          <LineChart data={data} margin={{ top: 6, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={LAB_GRID} vertical={false} />
            <XAxis dataKey="d" {...LAB_AXIS} minTickGap={40} tickFormatter={(d: string) => d.slice(5).replace("-", "/")} />
            <YAxis {...LAB_AXIS} width={64}
                   domain={[(min: number) => Math.min(min, avg ?? min), (max: number) => Math.max(max, avg ?? max)]}
                   tickFormatter={(v: number) => fmtAmount(v, currency, 0)} />
            {avg ? <ReferenceLine y={avg} stroke={LAB_INK.muted} strokeDasharray="4 3" strokeWidth={1.5} /> : null}
            <Tooltip
              contentStyle={LAB_TOOLTIP}
              cursor={{ stroke: LAB_INK.muted, strokeWidth: 1 }}
              formatter={(v) => [fmtAmount(Number(v), currency, 2), "close"]}
            />
            <Line type="monotone" dataKey="c" stroke={stroke} strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
