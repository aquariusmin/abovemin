'use client';

import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { chartSeries, palette } from '@/lib/palette';
import type { Chart } from '@/lib/research/schema';

// 이웃한 시리즈가 색상과 밝기 모두에서 갈리도록 팔레트 순서를 바꿔 쓴다(slate → rose → light slate → mauve → lavender).
const SERIES = [chartSeries[0], chartSeries[3], chartSeries[1], chartSeries[4], chartSeries[2]];
const DASH = [undefined, '6 3', '2 3', '8 3 2 3', '4 4'];

const fmt = (unit: string) => (v: unknown) =>
  typeof v === 'number' ? `${v.toLocaleString('ko-KR', { maximumFractionDigits: 2 })}${unit ? ` ${unit}` : ''}` : '—';

/** 시리즈들을 x 기준으로 한 줄씩 묶는다(Recharts의 행 형식). x 순서는 처음 나온 순서를 따른다. */
function toRows(chart: Chart) {
  const order: string[] = [];
  const rows = new Map<string, Record<string, string | number | null>>();
  chart.series.forEach((s, si) => {
    s.data.forEach(p => {
      if (!rows.has(p.x)) {
        order.push(p.x);
        rows.set(p.x, { x: p.x });
      }
      rows.get(p.x)![`s${si}`] = p.y;
    });
  });
  return order.map(x => rows.get(x)!);
}

export default function ReportChart({ chart, label }: { chart: Chart; label: string }) {
  const data = toRows(chart);
  const format = fmt(chart.unit);
  const axis = { stroke: palette.border, tick: { fill: palette.mutedForeground, fontSize: 12 }, tickLine: false };
  const tooltip = {
    formatter: format,
    contentStyle: { background: '#fff', border: `1px solid ${palette.border}`, borderRadius: 8, fontSize: 13 },
    labelStyle: { color: palette.ink },
  };
  const showLegend = chart.series.length > 1;

  return (
    <div className="h-[260px] sm:h-[320px]" role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        {chart.type === 'bar' ? (
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={palette.border} vertical={false} />
            <XAxis dataKey="x" {...axis} />
            <YAxis {...axis} width={56} tickFormatter={v => Number(v).toLocaleString('ko-KR')} />
            <Tooltip {...tooltip} cursor={{ fill: palette.cream }} />
            {showLegend && <Legend wrapperStyle={{ fontSize: 13 }} />}
            {chart.series.map((s, i) => (
              <Bar key={s.name} dataKey={`s${i}`} name={s.name} fill={SERIES[i]} radius={[3, 3, 0, 0]} isAnimationActive={false} />
            ))}
          </BarChart>
        ) : (
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={palette.border} vertical={false} />
            <XAxis dataKey="x" {...axis} />
            <YAxis {...axis} width={56} tickFormatter={v => Number(v).toLocaleString('ko-KR')} />
            <Tooltip {...tooltip} />
            {showLegend && <Legend wrapperStyle={{ fontSize: 13 }} />}
            {chart.series.map((s, i) => (
              <Line
                key={s.name}
                dataKey={`s${i}`}
                name={s.name}
                stroke={SERIES[i]}
                strokeDasharray={DASH[i]}
                strokeWidth={2}
                dot={{ r: 2.5 }}
                connectNulls={false}
                type="monotone"
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
