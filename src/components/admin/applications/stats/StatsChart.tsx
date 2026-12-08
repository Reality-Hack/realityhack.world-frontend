import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartPoint, formatNumber, SeriesMeta } from './statsUtils';

type TooltipPayloadItem = {
  dataKey?: string | number;
  value?: number | string | null;
  payload?: ChartPoint;
};

function StatsTooltip({
  active,
  payload,
  series,
}: {
  active?: boolean;
  payload?: readonly TooltipPayloadItem[];
  series: SeriesMeta[];
}): JSX.Element | null {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  if (!point) return null;
  return (
    <div className="rounded-md border border-gray-200 bg-white px-3 py-2 text-xs shadow-md">
      <div className="mb-1 font-semibold text-gray-900">
        {point.label}
        {point.partial ? <span className="ml-1 font-normal text-gray-500">(in progress)</span> : null}
      </div>
      {series.map((s) => {
        const value = point[s.key] as number | null | undefined;
        const isoWeek = point.isoWeeks[s.key];
        return (
          <div key={s.key} className="flex items-center gap-2 py-0.5">
            <span
              className="inline-block h-0.5 w-3"
              style={{
                backgroundColor: s.dashed ? 'transparent' : s.color,
                borderTop: s.dashed ? `2px dashed ${s.color}` : undefined,
              }}
            />
            <span className="text-gray-700">{s.name}</span>
            {isoWeek ? <span className="text-gray-400">{isoWeek}</span> : null}
            <span className="ml-auto pl-4 font-medium tabular-nums text-gray-900">
              {formatNumber(value)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

type DotProps = {
  cx?: number;
  cy?: number;
  index?: number;
  value?: number | null;
  payload?: ChartPoint;
};

/**
 * Marks a series' in-progress week with a hollow point so its partial count
 * isn't read as a slowdown. Other points get no marker.
 */
function partialWeekDot(seriesKey: string, color: string) {
  return function PartialWeekDot({ cx, cy, index, value, payload }: DotProps): JSX.Element {
    const key = `${seriesKey}-${index}`;
    if (cx == null || cy == null || value == null || !payload?.partialSeries[seriesKey]) {
      return <g key={key} />;
    }
    return <circle key={key} cx={cx} cy={cy} r={4} fill="#ffffff" stroke={color} strokeWidth={2} />;
  };
}

/** Legend in series order, with neutral text beside each series' line swatch. */
function SeriesLegend({ series }: { series: SeriesMeta[] }): JSX.Element {
  return (
    <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-gray-700">
      {series.map((s) => (
        <li key={s.key} className="flex items-center gap-1.5">
          <svg width="16" height="4" aria-hidden>
            <line
              x1="0" y1="2" x2="16" y2="2"
              stroke={s.color}
              strokeWidth={2}
              strokeDasharray={s.dashed ? '4 3' : undefined}
            />
          </svg>
          {s.name}
        </li>
      ))}
    </ul>
  );
}

export default function StatsChart({
  title,
  note,
  data,
  series,
  height = 280,
  connectGaps = false,
  showLegend = true,
}: {
  title: string;
  note?: string;
  data: ChartPoint[];
  series: SeriesMeta[];
  height?: number;
  /** Bridge excluded weeks (useful for running totals, which carry forward). */
  connectGaps?: boolean;
  showLegend?: boolean;
}): JSX.Element {
  return (
    <figure className="rounded-lg border border-gray-200 bg-white p-4">
      <figcaption className="mb-2">
        <span className="block text-sm font-semibold text-gray-800">{title}</span>
        {note ? <span className="block text-xs text-gray-500">{note}</span> : null}
      </figcaption>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid stroke="#e5e7eb" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: '#6b7280' }}
              tickLine={false}
              axisLine={{ stroke: '#d1d5db' }}
              interval="preserveStartEnd"
              minTickGap={16}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: '#6b7280' }}
              tickLine={false}
              axisLine={false}
              width={44}
            />
            <Tooltip
              cursor={{ stroke: '#9ca3af', strokeWidth: 1 }}
              content={(props) => (
                <StatsTooltip
                  active={props.active}
                  payload={props.payload as readonly TooltipPayloadItem[] | undefined}
                  series={series}
                />
              )}
            />
            {series.map((s) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.name}
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={s.dashed ? '6 4' : undefined}
                dot={partialWeekDot(s.key, s.color)}
                activeDot={{ r: 4, strokeWidth: 2, stroke: '#ffffff' }}
                connectNulls={connectGaps}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {showLegend ? <SeriesLegend series={series} /> : null}
    </figure>
  );
}
