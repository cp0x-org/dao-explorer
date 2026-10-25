import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTheme } from '@mui/material/styles';
import { chartInk, tooltipStyle } from '../chartTheme';
import { formatLog, formatPct } from 'domain/format';

export interface DivergingDatum {
  name: string;
  value: number | null;
  /** Secondary label shown in the tooltip. */
  detail?: string;
  /** Status text for null values. */
  status?: string;
}

interface Props {
  data: DivergingDatum[];
  valueLabel: string;
  unit?: 'log' | 'pct';
  /** Extra left width for long names. */
  labelWidth?: number;
}

/** Horizontal bars around zero for log changes. Null values render as an explicit empty row with its status. */
export default function DivergingBars({ data, valueLabel, unit = 'log', labelWidth = 150 }: Props) {
  const theme = useTheme();
  const ink = chartInk(theme);
  const fmt = (v: number) => (unit === 'pct' ? formatPct(v) : formatLog(v));
  const rows = data.map((d) => ({ ...d, plotted: d.value ?? 0 }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 56, left: 8, bottom: 0 }} barCategoryGap="30%">
        <CartesianGrid stroke={ink.grid} horizontal={false} />
        <XAxis
          type="number"
          tick={{ fill: ink.axis, fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => fmt(Number(v))}
        />
        <YAxis
          type="category"
          dataKey="name"
          tick={{ fill: ink.axis, fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          width={labelWidth}
          interval={0}
        />
        <ReferenceLine x={0} stroke={ink.axis} />
        <Tooltip
          contentStyle={tooltipStyle(theme)}
          cursor={{ fill: theme.palette.action.hover }}
          formatter={(_v, _n, item) => {
            const d = item.payload as DivergingDatum;
            if (d.value === null) return [d.status ?? 'no observation', valueLabel];
            return [`${formatPct(Math.exp(d.value) - 1)} (log ${formatLog(d.value)})`, valueLabel];
          }}
          labelFormatter={(label, payload) => {
            const d = payload && payload[0] ? (payload[0].payload as DivergingDatum) : undefined;
            return d?.detail ? `${label} — ${d.detail}` : String(label);
          }}
        />
        <Bar dataKey="plotted" name={valueLabel} maxBarSize={18} radius={[0, 4, 4, 0]} isAnimationActive={false}>
          {rows.map((d) => (
            <Cell key={d.name} fill={d.value === null ? 'transparent' : d.value >= 0 ? ink.positive : ink.negative} />
          ))}
          <LabelList
            dataKey="plotted"
            position="right"
            fill={ink.text}
            fontSize={11}
            formatter={(v: number) => {
              const d = rows.find((r) => r.plotted === v);
              return d && d.value === null ? (d.status ?? 'no observation') : fmt(Number(v));
            }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
