import { ApplicationWeeklyStats } from '@/types/models';

/**
 * Categorical series colors, assigned in this fixed order: slot 1 is always the
 * focus event, comparison events take the following slots in selection order.
 * Validated light-mode palette (adjacent-pair CVD safe for line charts).
 */
export const SERIES_COLORS = [
  '#2a78d6', // blue
  '#eb6834', // orange
  '#1baf7a', // aqua
  '#eda100', // yellow
  '#e87ba4', // magenta
  '#008300', // green
  '#6250d6', // violet
  '#e34948', // red
];

/** The comparison average is a neutral, dashed reference line, not a series hue. */
export const AVERAGE_COLOR = '#52514e';
export const AVERAGE_KEY = '__average';

export type Metric = 'count' | 'cumulative';

export type ChartPoint = {
  key: string;
  label: string;
  excluded: boolean;
  partial: boolean;
  /** ISO week per event id, for the tooltip. */
  isoWeeks: Record<string, string | null>;
  /** Event ids whose value at this point is an in-progress week. */
  partialSeries: Record<string, boolean>;
  [seriesKey: string]:
    | string
    | number
    | boolean
    | null
    | Record<string, string | null>
    | Record<string, boolean>;
};

export type SeriesMeta = {
  key: string;
  name: string;
  color: string;
  dashed: boolean;
};

export function getSeriesMeta(stats: ApplicationWeeklyStats): SeriesMeta[] {
  const series: SeriesMeta[] = stats.events.map((event, index) => ({
    key: event.id,
    name: event.role === 'focus' ? `${event.name} (focus)` : event.name,
    color: SERIES_COLORS[index % SERIES_COLORS.length],
    dashed: false,
  }));
  if (stats.events.some((e) => e.role === 'comparison')) {
    series.push({ key: AVERAGE_KEY, name: 'Comparison average', color: AVERAGE_COLOR, dashed: true });
  }
  return series;
}

/**
 * Flatten rows into Recharts points. Excluded weeks are dropped from the x-axis
 * entirely so the charts close up around them; their raw counts stay in the table.
 * `groupKey` selects a participation-class breakdown instead of the total.
 */
export function buildChartData(
  stats: ApplicationWeeklyStats,
  metric: Metric,
  groupKey?: string,
): ChartPoint[] {
  return stats.rows.filter((row) => !row.excluded).map((row) => {
    const point: ChartPoint = {
      key: row.key,
      label: row.label,
      excluded: row.excluded,
      partial: row.partial,
      isoWeeks: {},
      partialSeries: {},
    };
    row.series.forEach((series) => {
      point.isoWeeks[series.event_id] = series.iso_week;
      point.partialSeries[series.event_id] = series.partial;
      const source = groupKey ? series.groups.find((g) => g.key === groupKey) : series;
      point[series.event_id] = source?.[metric] ?? null;
    });
    if (row.average) {
      const source = groupKey ? row.average.groups.find((g) => g.key === groupKey) : row.average;
      point[AVERAGE_KEY] = source?.[metric] ?? null;
    } else {
      point[AVERAGE_KEY] = null;
    }
    return point;
  });
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return '–';
  return Number.isInteger(value) ? value.toLocaleString() : value.toLocaleString(undefined, {
    maximumFractionDigits: 1,
  });
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return '–';
  const sign = value > 0 ? '+' : value < 0 ? '−' : '±';
  return `${sign}${Math.abs(value).toFixed(1)}%`;
}

export function downloadBlob(fileName: string, data: Blob): void {
  const link = document.createElement('a');
  const url = URL.createObjectURL(data);
  link.download = fileName;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}
