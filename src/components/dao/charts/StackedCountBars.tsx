import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis, LabelList } from 'recharts';
import { useTheme } from '@mui/material/styles';
import { chartInk, tooltipStyle } from '../chartTheme';

export interface StackedSeries {
  key: string;
  label: string;
  color: string;
}

interface Props {
  data: Record<string, string | number>[];
  xKey: string;
  series: StackedSeries[];
  /** Show the total above each bar. */
  totals?: boolean;
  layout?: 'vertical' | 'horizontal';
}

/** Counts of rows by category, stacked by a second dimension. Counts only; never amounts. */
export default function StackedCountBars({ data, xKey, series, totals = true, layout = 'horizontal' }: Props) {
  const theme = useTheme();
  const ink = chartInk(theme);
  const isVertical = layout === 'vertical';
  const withTotal = data.map((d) => ({ ...d, __total: series.reduce((s, k) => s + Number(d[k.key] ?? 0), 0) }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={withTotal}
        layout={layout}
        margin={{ top: 16, right: isVertical ? 32 : 8, left: isVertical ? 8 : -16, bottom: 0 }}
        barCategoryGap="28%"
      >
        <CartesianGrid stroke={ink.grid} strokeDasharray="0" vertical={isVertical} horizontal={!isVertical} />
        {isVertical ? (
          <XAxis type="number" tick={{ fill: ink.axis, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
        ) : (
          <XAxis dataKey={xKey} tick={{ fill: ink.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
        )}
        {isVertical ? (
          <YAxis type="category" dataKey={xKey} tick={{ fill: ink.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={150} />
        ) : (
          <YAxis tick={{ fill: ink.axis, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
        )}
        <Tooltip contentStyle={tooltipStyle(theme)} cursor={{ fill: theme.palette.action.hover }} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12, color: ink.axis }} iconSize={10} />}
        {series.map((s, i) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.label}
            stackId="a"
            fill={s.color}
            stroke={theme.palette.background.default}
            strokeWidth={2}
            maxBarSize={isVertical ? 22 : 48}
          >
            {totals && i === series.length - 1 && (
              <LabelList dataKey="__total" position={isVertical ? 'right' : 'top'} fill={ink.text} fontSize={11} />
            )}
          </Bar>
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
