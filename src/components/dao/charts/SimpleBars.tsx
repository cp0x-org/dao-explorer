import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTheme } from '@mui/material/styles';
import { chartInk, tooltipStyle } from '../chartTheme';

export interface SimpleDatum {
  name: string;
  value: number | null;
  color?: string;
  detail?: string;
}

interface Props {
  data: SimpleDatum[];
  valueLabel: string;
  format?: (v: number) => string;
  layout?: 'vertical' | 'horizontal';
  labelWidth?: number;
}

/** One-series bars (one hue) with direct labels; null values are drawn as gaps labelled "no data". */
export default function SimpleBars({ data, valueLabel, format = (v) => String(v), layout = 'vertical', labelWidth = 150 }: Props) {
  const theme = useTheme();
  const ink = chartInk(theme);
  const rows = data.map((d) => ({ ...d, plotted: d.value ?? 0 }));
  const isVertical = layout === 'vertical';
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={rows}
        layout={layout}
        margin={{ top: 16, right: isVertical ? 56 : 8, left: isVertical ? 8 : -12, bottom: 0 }}
        barCategoryGap="30%"
      >
        <CartesianGrid stroke={ink.grid} horizontal={!isVertical} vertical={isVertical} />
        {isVertical ? (
          <XAxis
            type="number"
            tick={{ fill: ink.axis, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => format(Number(v))}
          />
        ) : (
          <XAxis dataKey="name" tick={{ fill: ink.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
        )}
        {isVertical ? (
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fill: ink.axis, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={labelWidth}
            interval={0}
          />
        ) : (
          <YAxis tick={{ fill: ink.axis, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => format(Number(v))} />
        )}
        <Tooltip
          contentStyle={tooltipStyle(theme)}
          cursor={{ fill: theme.palette.action.hover }}
          formatter={(_v, _n, item) => {
            const d = item.payload as SimpleDatum;
            return [d.value === null ? 'no data' : format(d.value), d.detail ? `${valueLabel} — ${d.detail}` : valueLabel];
          }}
        />
        <Bar
          dataKey="plotted"
          name={valueLabel}
          maxBarSize={isVertical ? 18 : 40}
          radius={isVertical ? [0, 4, 4, 0] : [4, 4, 0, 0]}
          isAnimationActive={false}
        >
          {rows.map((d) => (
            <Cell key={d.name} fill={d.value === null ? 'transparent' : (d.color ?? ink.accent)} />
          ))}
          <LabelList
            dataKey="plotted"
            position={isVertical ? 'right' : 'top'}
            fill={ink.text}
            fontSize={11}
            formatter={(v: number) => {
              const d = rows.find((r) => r.plotted === v && r.value === null);
              return d ? 'no data' : format(Number(v));
            }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
