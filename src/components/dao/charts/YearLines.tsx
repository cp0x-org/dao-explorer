import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, LabelList } from 'recharts';
import { useTheme } from '@mui/material/styles';
import { chartInk, daoColors, tooltipStyle } from '../chartTheme';
import { DAO_LABELS } from 'domain/labels';
import { DAO_IDS, DaoId } from 'domain/types';

interface Props {
  /** One row per year with a column per DAO (null = no data, rendered as a gap). */
  data: ({ year: number } & Partial<Record<DaoId, number | null>>)[];
  daos?: DaoId[];
  format: (v: number) => string;
  valueLabel: string;
}

/** Multi-DAO yearly lines. Colour follows the DAO (fixed), legend always present, end labels direct. */
export default function YearLines({ data, daos = DAO_IDS, format, valueLabel }: Props) {
  const theme = useTheme();
  const ink = chartInk(theme);
  const colors = daoColors(theme);
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 16, right: 48, left: -8, bottom: 0 }}>
        <CartesianGrid stroke={ink.grid} vertical={false} />
        <XAxis dataKey="year" tick={{ fill: ink.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: ink.axis, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => format(Number(v))} />
        <Tooltip
          contentStyle={tooltipStyle(theme)}
          formatter={(v, name) => [v === null || v === undefined ? 'no data' : format(Number(v)), `${name} ${valueLabel}`]}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: ink.axis }} iconSize={10} />
        {daos.map((dao) => (
          <Line
            key={dao}
            type="monotone"
            dataKey={dao}
            name={DAO_LABELS[dao]}
            stroke={colors[dao]}
            strokeWidth={2}
            dot={{ r: 4, strokeWidth: 2, stroke: theme.palette.background.default, fill: colors[dao] }}
            activeDot={{ r: 6 }}
            connectNulls={false}
            isAnimationActive={false}
          >
            <LabelList
              dataKey={dao}
              content={(props) => {
                const { x, y, value, index } = props as { x?: number; y?: number; value?: number | null; index?: number };
                if (value === null || value === undefined || index !== data.length - 1 || x === undefined || y === undefined) return null;
                return (
                  <text x={x + 8} y={y + 4} fontSize={11} fill={ink.text}>
                    {DAO_LABELS[dao]}
                  </text>
                );
              }}
            />
          </Line>
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
