import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import CustomSelect, { CustomMultiSelect } from '@/components/CustomSelect';
import StatsChart from '@/components/admin/applications/stats/StatsChart';
import {
  AVERAGE_KEY,
  buildChartData,
  downloadBlob,
  formatNumber,
  formatPercent,
  getSeriesMeta,
} from '@/components/admin/applications/stats/statsUtils';
import {
  applicationStatsWeeklyRetrieve,
  useApplicationStatsWeeklyRetrieve,
  useEventsGetActiveRetrieve,
  useEventsList,
} from '@/types/endpoints';
import {
  ApplicationStatsWeeklyRetrieveParams,
  ApplicationStatsWeeklyRetrieveParticipationClassItem,
  ApplicationWeeklyStats,
  Event,
} from '@/types/models';
import { getApiErrorMessage } from '@/lib/custom-axios';
import { PARTICIPATION_CLASS_LABELS } from '@/lib/participationLabels';

type Mode = 'relative' | 'calendar';

const PARTICIPATION_CLASS_OPTIONS: { value: ApplicationStatsWeeklyRetrieveParticipationClassItem; label: string }[] = [
  { value: 'P', label: PARTICIPATION_CLASS_LABELS.P },
  { value: 'M', label: PARTICIPATION_CLASS_LABELS.M },
  { value: 'J', label: PARTICIPATION_CLASS_LABELS.J },
];

/** The only classes that receive applications; always shown in the per-class section. */
const APPLICATION_CLASSES = PARTICIPATION_CLASS_OPTIONS.map((o) => o.value);

/** Wait this long after the last week toggle before refetching, so quick toggles batch. */
const EXCLUDE_DEBOUNCE_MS = 400;

/** How many earlier events to preselect for comparison when the focus changes. */
const DEFAULT_COMPARISON_COUNT = 3;

function byStartDesc(a: Event, b: Event): number {
  return b.start_date.localeCompare(a.start_date);
}

function SegmentedToggle<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}): JSX.Element {
  return (
    <div className="inline-flex rounded-md border border-gray-300 bg-white p-0.5" role="radiogroup">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={`rounded px-3 py-1.5 text-sm transition-colors ${
            value === option.value
              ? 'bg-themePrimary text-white'
              : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function ControlLabel({ children }: { children: React.ReactNode }): JSX.Element {
  return <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500">{children}</span>;
}

function SummaryTile({ stats }: { stats: ApplicationWeeklyStats }): JSX.Element {
  const { summary } = stats;
  const hasComparison = stats.events.some((e) => e.role === 'comparison');
  const diff = summary.diff_percent;
  const arrow = diff === null ? '' : diff > 0 ? '▲' : diff < 0 ? '▼' : '▶';

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-gray-500">
        Running total vs comparison average
      </div>
      {!hasComparison ? (
        <p className="mt-2 text-sm text-gray-600">Select one or more comparison events.</p>
      ) : summary.week_key === null ? (
        <p className="mt-2 text-sm text-gray-600">No complete weeks with data for the focus event yet.</p>
      ) : (
        <>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-4xl font-semibold tabular-nums text-gray-900">
              {formatPercent(diff)}
            </span>
            {arrow ? (
              <span className="text-lg text-gray-500" aria-hidden>
                {arrow}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-gray-600">
            {formatNumber(summary.focus_cumulative)} applications vs{' '}
            {formatNumber(summary.average_cumulative)} average, through {summary.week_label}
            {summary.partial ? (
              <>
                {' '}(in progress). Past events&apos; figures for this week are full weeks, so
                this reads low until the week ends.
              </>
            ) : (
              '.'
            )}
          </p>
        </>
      )}
    </div>
  );
}

function InferredWindowNotice({ stats }: { stats: ApplicationWeeklyStats }): JSX.Element | null {
  if (stats.mode !== 'relative') return null;
  const inferred = stats.events.filter((e) => e.open_inferred || e.close_inferred);
  if (!inferred.length) return null;
  return (
    <div className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-600">
      <span className="font-medium text-gray-700">Estimated application windows: </span>
      {inferred.map((e, i) => (
        <span key={e.id}>
          {i > 0 ? '; ' : ''}
          {e.name}
          {' ('}
          {[e.open_inferred && 'opens at first application', e.close_inferred && 'closes at event start']
            .filter(Boolean)
            .join(', ')}
          {')'}
        </span>
      ))}
      . Set exact dates on each event&apos;s details page.
    </div>
  );
}

function WeekTable({
  stats,
  excludedWeeks,
  updating,
  onToggleWeek,
}: {
  stats: ApplicationWeeklyStats;
  /** Local selection, so checkboxes react before the refetched numbers arrive. */
  excludedWeeks: string[];
  updating: boolean;
  onToggleWeek: (key: string) => void;
}): JSX.Element {
  const hasAverage = stats.events.some((e) => e.role === 'comparison');
  const numberCell = `whitespace-nowrap px-3 py-1.5 text-right tabular-nums transition-opacity ${
    updating ? 'opacity-50' : ''
  }`;
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
          <tr>
            <th className="px-3 py-2">Include</th>
            <th className="px-3 py-2">Week</th>
            {stats.events.map((event) => (
              <th key={event.id} className="px-3 py-2 text-right">
                {event.name}
                {event.role === 'focus' ? <span className="ml-1 normal-case">(focus)</span> : null}
              </th>
            ))}
            {hasAverage ? <th className="px-3 py-2 text-right">Average</th> : null}
            {hasAverage ? <th className="px-3 py-2 text-right">Focus vs avg</th> : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {stats.rows.map((row) => {
            const excluded = excludedWeeks.includes(row.key);
            return (
              <tr key={row.key} className={excluded ? 'bg-gray-50 text-gray-400' : 'text-gray-800'}>
                <td className="px-3 py-1.5">
                  <input
                    type="checkbox"
                    className="rounded border-gray-300 text-themePrimary focus:ring-themePrimary"
                    checked={!excluded}
                    onChange={() => onToggleWeek(row.key)}
                    aria-label={`Include ${row.label}`}
                  />
                </td>
                <td className="whitespace-nowrap px-3 py-1.5 font-medium">
                  {row.label}
                  {row.partial ? <span className="ml-1 text-xs font-normal text-gray-500">(in progress)</span> : null}
                </td>
                {row.series.map((series) => (
                  <td key={series.event_id} className={numberCell}>
                    {formatNumber(series.count)}
                    {series.cumulative !== null ? (
                      <span className="ml-1 text-xs text-gray-400">
                        ({formatNumber(series.cumulative)})
                      </span>
                    ) : null}
                    {series.iso_week && stats.mode === 'relative' ? (
                      <span className="block text-[10px] text-gray-400">{series.iso_week}</span>
                    ) : null}
                  </td>
                ))}
                {hasAverage ? (
                  <td className={numberCell}>
                    {formatNumber(row.average?.count)}
                    {row.average?.cumulative != null ? (
                      <span className="ml-1 text-xs text-gray-400">({formatNumber(row.average.cumulative)})</span>
                    ) : null}
                  </td>
                ) : null}
                {hasAverage ? (
                  <td className={numberCell}>
                    {formatPercent(row.diff_percent)}
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="border-t border-gray-100 px-3 py-2 text-xs text-gray-500">
        Weekly count with running total in parentheses. Unchecked weeks are dropped from running
        totals, averages and the comparison.
      </p>
    </div>
  );
}

export default function ApplicationStatsPage(): JSX.Element {
  const { data: events } = useEventsList({});
  const { data: activeEvent, isLoading: activeEventLoading } = useEventsGetActiveRetrieve();

  const sortedEvents = useMemo(() => [...(events ?? [])].sort(byStartDesc), [events]);

  const [focusId, setFocusId] = useState<string>('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode>('relative');
  const [participationClasses, setParticipationClasses] = useState<
    ApplicationStatsWeeklyRetrieveParticipationClassItem[]
  >([]);
  // `excludedWeeks` drives the checkboxes immediately; `requestedExclusions`
  // trails it by EXCLUDE_DEBOUNCE_MS and is what gets sent to the API.
  const [excludedWeeks, setExcludedWeeksState] = useState<string[]>([]);
  const [requestedExclusions, setRequestedExclusions] = useState<string[]>([]);
  const debounceTimer = useRef<ReturnType<typeof setTimeout>>();
  const [exporting, setExporting] = useState(false);

  useEffect(() => () => clearTimeout(debounceTimer.current), []);

  /** Apply exclusions to both local state and the request right away (resets). */
  const setExcludedWeeks = (weeks: string[]): void => {
    clearTimeout(debounceTimer.current);
    setExcludedWeeksState(weeks);
    setRequestedExclusions(weeks);
  };

  const changeFocus = (id: string): void => {
    setFocusId(id);
    setExcludedWeeks([]);
    const focus = sortedEvents.find((e) => e.id === id);
    if (!focus) return;
    setCompareIds(
      sortedEvents
        .filter((e) => e.id !== id && e.start_date < focus.start_date)
        .slice(0, DEFAULT_COMPARISON_COUNT)
        .map((e) => e.id!),
    );
  };

  // Default the focus to the active event (or the most recent one) once loaded.
  useEffect(() => {
    if (focusId || !sortedEvents.length || activeEventLoading) return;
    changeFocus(activeEvent?.id ?? sortedEvents[0].id ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEvent, activeEventLoading, sortedEvents, focusId]);

  const changeMode = (next: Mode): void => {
    setMode(next);
    setExcludedWeeks([]); // week keys differ between modes
  };

  const toggleClass = (value: ApplicationStatsWeeklyRetrieveParticipationClassItem): void => {
    setParticipationClasses((current) =>
      current.includes(value) ? current.filter((c) => c !== value) : [...current, value],
    );
  };

  const toggleWeek = (key: string): void => {
    const next = excludedWeeks.includes(key)
      ? excludedWeeks.filter((k) => k !== key)
      : [...excludedWeeks, key];
    setExcludedWeeksState(next);
    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => setRequestedExclusions(next), EXCLUDE_DEBOUNCE_MS);
  };

  const params: ApplicationStatsWeeklyRetrieveParams = {
    event: focusId,
    compare: compareIds,
    mode,
    participation_class: participationClasses,
    exclude_weeks: requestedExclusions,
  };

  const { data: stats, error, isLoading, isValidating } = useApplicationStatsWeeklyRetrieve(params, {
    swr: { enabled: !!focusId, keepPreviousData: true },
  });

  // The per-class section ignores the class filter above so every class stays visible.
  const { data: classStats, isValidating: classValidating } = useApplicationStatsWeeklyRetrieve(
    {
      ...params,
      participation_class: APPLICATION_CLASSES,
      group_by: 'participation_class',
    },
    { swr: { enabled: !!focusId, keepPreviousData: true } },
  );

  const handleExport = async (): Promise<void> => {
    setExporting(true);
    try {
      const blob = await applicationStatsWeeklyRetrieve(
        // Use the latest selection even if the debounced refetch hasn't fired yet.
        { ...params, exclude_weeks: excludedWeeks, group_by: 'participation_class', export: 'csv' },
        { responseType: 'blob' },
      );
      const focusName = sortedEvents.find((e) => e.id === focusId)?.name ?? 'event';
      const slug = focusName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      downloadBlob(`application-stats-${slug}-${mode}.csv`, blob as unknown as Blob);
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Failed to export CSV'));
    } finally {
      setExporting(false);
    }
  };

  const eventOptions = sortedEvents.map((e) => ({ value: e.id!, label: e.name }));
  const series = stats ? getSeriesMeta(stats) : [];
  const groupLabels = classStats?.groups ?? [];
  // True while a toggle is waiting on its debounce or new numbers are loading.
  const updating =
    excludedWeeks.join() !== requestedExclusions.join() || isValidating || classValidating;

  return (
    <div className="flex flex-col gap-4 pb-8">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <ControlLabel>Focus event</ControlLabel>
          <CustomSelect
            label="Focus event"
            value={focusId}
            onChange={changeFocus}
            options={eventOptions}
            search
            width="240px"
          />
        </div>
        <div>
          <ControlLabel>Compare against</ControlLabel>
          <CustomMultiSelect
            label="Comparison events"
            value={compareIds}
            onChange={(ids) => setCompareIds(ids)}
            options={eventOptions.filter((o) => o.value !== focusId)}
            search
            width="360px"
          />
        </div>
        {/* Same checkbox group as the Applications tab filter. */}
        <fieldset className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-200 rounded-md shadow-sm">
          <legend className="text-xs text-gray-500 px-1">
            Participation class{participationClasses.length === 0 && ' (all)'}
          </legend>
          {PARTICIPATION_CLASS_OPTIONS.map(({ label, value }) => (
            <label key={value} className="flex items-center gap-1.5 cursor-pointer select-none text-sm">
              <input
                type="checkbox"
                checked={participationClasses.includes(value)}
                onChange={() => toggleClass(value)}
                className="cursor-pointer accent-[#1677FF]"
              />
              {label}
            </label>
          ))}
        </fieldset>
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <ControlLabel>Align weeks by</ControlLabel>
          <SegmentedToggle<Mode>
            value={mode}
            onChange={changeMode}
            options={[
              { value: 'relative', label: 'Weeks since applications opened' },
              { value: 'calendar', label: 'Calendar ISO week' },
            ]}
          />
        </div>
        <div className="ml-auto flex items-center gap-3">
          {excludedWeeks.length ? (
            <button
              type="button"
              className="text-sm text-themePrimary hover:underline"
              onClick={() => setExcludedWeeks([])}
            >
              Include all weeks ({excludedWeeks.length} excluded)
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={!stats || exporting}
            className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>
      </div>

      {error ? (
        <p className="text-sm text-red-700">{getApiErrorMessage(error, 'Failed to load application stats')}</p>
      ) : null}
      {!stats && isLoading ? <p className="text-sm text-gray-500">Loading…</p> : null}

      {stats ? (
        <>
          <InferredWindowNotice stats={stats} />
          <div
            className={`flex flex-col gap-4 transition-opacity ${updating ? 'opacity-60' : ''}`}
            aria-busy={updating}
          >
            <div className="grid gap-4 md:grid-cols-3">
              <SummaryTile stats={stats} />
              <div className="md:col-span-2">
                <StatsChart
                  title="Running total of applications"
                  data={buildChartData(stats, 'cumulative')}
                  series={series}
                  connectGaps
                />
              </div>
            </div>
            <StatsChart
              title="Applications per week"
              note="Hollow point = current week, still in progress."
              data={buildChartData(stats, 'count')}
              series={series}
              height={240}
            />

            {classStats && groupLabels.length ? (
              <section>
                <h2 className="mb-2 text-sm font-semibold text-gray-800">
                  Running total by participation class
                </h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {groupLabels.map((group) => (
                    <StatsChart
                      key={group.key}
                      title={group.label}
                      data={buildChartData(classStats, 'cumulative', group.key)}
                      series={series}
                      height={200}
                      connectGaps
                      showLegend={false}
                    />
                  ))}
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Colors match the legend above
                  {series.some((s) => s.key === AVERAGE_KEY) ? '; dashed line is the comparison average' : ''}.
                  Always shows every class, regardless of the participation class filter above.
                  The CSV export includes per-class weekly counts for the filtered classes.
                </p>
              </section>
            ) : null}
          </div>

          <WeekTable
            stats={stats}
            excludedWeeks={excludedWeeks}
            updating={updating}
            onToggleWeek={toggleWeek}
          />
        </>
      ) : null}
    </div>
  );
}
