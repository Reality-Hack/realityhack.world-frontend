import { useSession } from '@/auth/client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DateTime } from 'luxon';
import { toast } from 'sonner';
import Axios from 'axios';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import {
  useEventsGavelClearCreate,
  useEventsGavelInvitesCreate,
  useEventsGavelStateCreate,
  useEventsGavelSyncCreate,
  useEventsGavelSyncRetrieve,
  useEventsList
} from '@/types/endpoints';
import {
  Event,
  GavelAllowDeactivateRequest,
  GavelClearResult,
  GavelDeactivations,
  GavelError,
  GavelEventStateRequestRequest,
  GavelInviteRequestRequest,
  GavelRecordCounts,
  GavelSyncLog,
  GavelSyncLogResultProperty,
  GavelSyncResult
} from '@/types/models';
import { getApiErrorMessage } from '@/lib/custom-axios';
import { useAuth } from '@/contexts/AuthContext';
import Loader from '@/components/Loader';
import { JudgeRecords, ProjectRecords } from './SyncRecords';

const COUNT_COLUMNS: { key: keyof GavelRecordCounts; label: string }[] = [
  { key: 'created', label: 'Added' },
  { key: 'updated', label: 'Updated' },
  { key: 'unchanged', label: 'Unchanged' },
  { key: 'deactivated', label: 'Disabled' },
  { key: 'deactivation_blocked', label: 'Kept (judging started)' },
  { key: 'locked', label: 'Skipped (locked)' }
];

const stateButton =
  'border border-gray-300 bg-white px-2 py-0.5 rounded-md text-sm text-gray-800 hover:bg-gray-50 disabled:opacity-50';

const formatDate = (date: string | null | undefined) =>
  date
    ? DateTime.fromISO(date).toLocaleString(DateTime.DATETIME_SHORT)
    : 'Never';

/** Gavel's 409 when a sync would disable more records than its limit without approval. */
function deactivationsNeedingApproval(error: unknown): GavelDeactivations | null {
  if (!Axios.isAxiosError<GavelError>(error)) return null;
  const data = error.response?.data;
  return error.response?.status === 409 &&
    data?.code === 'deactivation_confirmation_required' &&
    data.deactivations
    ? data.deactivations
    : null;
}

/** Approves exactly the records listed, by kind. */
const approve = (records: {
  projects?: { external_id: string }[];
  judges?: { external_id: string }[];
}): GavelAllowDeactivateRequest => ({
  projects: (records.projects ?? []).map(r => r.external_id),
  judges: (records.judges ?? []).map(r => r.external_id)
});

const isClearResult = (
  result: GavelSyncResult | GavelClearResult
): result is GavelClearResult => 'deleted' in result;

function describeResult(result: GavelSyncLogResultProperty | undefined) {
  if (!result) return '';
  if (isClearResult(result)) {
    return (
      `Deleted ${result.deleted.projects} projects and ${result.deleted.judges} judges; ` +
      `disabled ${result.deactivated.projects} projects and ${result.deactivated.judges} judges with votes`
    );
  }
  const part = (label: string, counts?: GavelRecordCounts) =>
    counts
      ? `${label}: ${counts.created} added, ${counts.updated} updated, ${counts.deactivated} disabled`
      : null;
  return [part('Projects', result.projects), part('Judges', result.judges)]
    .filter(Boolean)
    .join(' · ');
}

function SyncResultTable({ result }: { result: GavelSyncResult }) {
  const rows = [
    { label: 'Projects', counts: result.projects },
    { label: 'Judges', counts: result.judges }
  ].filter(row => row.counts);

  return (
    <table className="w-full text-sm text-left">
      <thead>
        <tr className="border-b border-gray-200">
          <th className="py-2 pr-4 font-semibold" />
          {COUNT_COLUMNS.map(column => (
            <th key={column.key} className="py-2 pr-4 font-semibold">
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(row => (
          <tr key={row.label} className="border-b border-gray-100">
            <td className="py-2 pr-4 font-semibold">{row.label}</td>
            {COUNT_COLUMNS.map(column => (
              <td key={column.key} className="py-2 pr-4">
                {row.counts?.[column.key] ?? 0}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function GavelSyncAdminPage() {
  const { data: session } = useSession();
  const { can, status: authStatus } = useAuth();
  // the gavel role (see deriveCapabilities)
  const canManageJudgingSync = can('admin.judgingSync');
  const accessToken = session?.access_token;

  const { data: events, isLoading: isLoadingEvents } = useEventsList(
    {},
    {
      swr: { enabled: !!accessToken && canManageJudgingSync }
    }
  );

  const [eventId, setEventId] = useState<string>('');
  const [busyAction, setBusyAction] = useState<
    'sync' | 'clear' | 'invite' | 'state' | null
  >(null);
  const [sendInvites, setSendInvites] = useState(false);
  // a dry run of the sync: what's in sync with Gavel and what a sync would change
  const [preview, setPreview] = useState<GavelSyncResult | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  // set when Gavel asks to approve deactivations before syncing
  const [pendingDeactivations, setPendingDeactivations] =
    useState<GavelDeactivations | null>(null);

  // default to the active event once events load
  useEffect(() => {
    if (!eventId && events?.length) {
      const active =
        events.find((event: Event) => event.is_active) ?? events[0];
      setEventId(active.id ?? '');
    }
  }, [events, eventId]);

  const {
    data: status,
    error: statusError,
    isLoading: isLoadingStatus,
    mutate: refreshStatus
  } = useEventsGavelSyncRetrieve(eventId, {
    swr: {
      enabled: !!accessToken && canManageJudgingSync,
      // each load calls Gavel, so don't reload every time the tab gets focus
      revalidateOnFocus: false
    }
  });
  // The sync mutation shares the status query's key, so SWR would reload the
  // status after every trigger, previews included. Reload explicitly instead.
  const { trigger: triggerSync } = useEventsGavelSyncCreate(eventId, {
    swr: { revalidate: false }
  });
  const { trigger: triggerClear } = useEventsGavelClearCreate(eventId);
  const { trigger: triggerInvites } = useEventsGavelInvitesCreate(eventId);
  const { trigger: triggerState } = useEventsGavelStateCreate(eventId);
  // judges being sent a link from their row, so only those buttons show busy
  const [invitingJudges, setInvitingJudges] = useState<Set<string>>(new Set());

  // previews for an event the admin has since switched away from are dropped
  const currentEventId = useRef(eventId);
  currentEventId.current = eventId;

  const runPreview = useCallback(async () => {
    const forEventId = eventId;
    setIsPreviewing(true);
    setPreviewError(null);
    try {
      // dry runs never send invites and aren't logged
      const result = await triggerSync({ dry_run: true, send_invites: false });
      if (currentEventId.current === forEventId) setPreview(result);
    } catch (error) {
      if (currentEventId.current === forEventId) {
        setPreview(null);
        setPreviewError(getApiErrorMessage(error));
      }
    } finally {
      if (currentEventId.current === forEventId) setIsPreviewing(false);
    }
  }, [eventId, triggerSync]);

  // preview as soon as an event is picked, so the tables show the current state
  useEffect(() => {
    setPreview(null);
    setPreviewError(null);
    if (eventId && accessToken && canManageJudgingSync) runPreview();
    // runPreview changes with eventId; the token refreshing shouldn't re-run it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, canManageJudgingSync, !!accessToken]);

  // The records the preview shows as removed. Applying the preview approves
  // exactly these, so anything that drops out after the preview is refused.
  const previewedDeactivations = (): GavelAllowDeactivateRequest =>
    approve({
      projects: preview?.records?.projects.filter(r => r.status === 'removed'),
      judges: preview?.records?.judges.filter(r => r.status === 'removed')
    });

  const handleSync = async (
    allowDeactivate: GavelAllowDeactivateRequest = previewedDeactivations()
  ) => {
    if (!accessToken) return;
    setBusyAction('sync');
    setPendingDeactivations(null);
    try {
      const result = await triggerSync({
        dry_run: false,
        send_invites: sendInvites,
        allow_deactivate: allowDeactivate
      });
      toast.success(`Synced to Gavel. ${describeResult(result)}`);
      if (result.invites_queued !== undefined) {
        toast.success(
          `Queued login links for ${result.invites_queued} new judges.`
        );
      }
      if (result.invite_error) {
        toast.error(
          `Synced, but some invite emails failed: ${result.invite_error}`
        );
      }
      await Promise.all([refreshStatus(), runPreview()]);
    } catch (error) {
      const deactivations = deactivationsNeedingApproval(error);
      if (deactivations) {
        // nothing was saved; ask, then retry with these approved
        setPendingDeactivations(deactivations);
      } else {
        toast.error(`Sync failed: ${getApiErrorMessage(error)}`);
      }
      await refreshStatus();
    } finally {
      setBusyAction(null);
    }
  };

  const handleInvites = async (request: GavelInviteRequestRequest) => {
    if (!accessToken) return;
    const judgeIds = request.external_ids ?? [];
    if (request.only) setBusyAction('invite');
    setInvitingJudges(current => new Set([...current, ...judgeIds]));
    try {
      const result = await triggerInvites(request);
      if (result.invite_error) {
        toast.error(`Couldn't queue login links: ${result.invite_error}`);
      } else if (result.queued.length) {
        toast.success(
          `Queued login links for ${result.queued.length} ${
            result.queued.length === 1 ? 'judge' : 'judges'
          }.`
        );
      } else if (request.only) {
        toast.success('Every judge has already been sent a login link.');
      }
      const judgeName = (externalId: string) =>
        preview?.records?.judges.find(j => j.external_id === externalId)?.name ??
        externalId;
      result.skipped.forEach(skipped =>
        toast.error(
          `Didn't send to ${judgeName(skipped.external_id)}: ${skipped.reason}`
        )
      );
      await Promise.all([refreshStatus(), runPreview()]);
    } catch (error) {
      toast.error(`Sending login links failed: ${getApiErrorMessage(error)}`);
    } finally {
      if (request.only) setBusyAction(null);
      setInvitingJudges(current => {
        const next = new Set(current);
        judgeIds.forEach(id => next.delete(id));
        return next;
      });
    }
  };

  const handleState = async (
    state: GavelEventStateRequestRequest,
    done: string,
    confirmation?: string
  ) => {
    if (!accessToken) return;
    if (confirmation && !window.confirm(confirmation)) return;
    setBusyAction('state');
    try {
      await triggerState(state);
      toast.success(done);
      await Promise.all([refreshStatus(), runPreview()]);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusyAction(null);
    }
  };

  const handleClear = async () => {
    if (!accessToken) return;
    const confirmed = window.confirm(
      'Remove all projects and judges for this event from Gavel? ' +
        'Projects and judges that already have votes will be disabled instead of deleted.'
    );
    if (!confirmed) return;
    setBusyAction('clear');
    try {
      const result = await triggerClear();
      toast.success(describeResult(result));
      await Promise.all([refreshStatus(), runPreview()]);
    } catch (error) {
      toast.error(`Clear failed: ${getApiErrorMessage(error)}`);
    } finally {
      setBusyAction(null);
    }
  };

  if (authStatus === 'loading') {
    return <Loader />;
  }

  // NavGuard already redirects users without access away from this page;
  // this is a second check in case the page is ever rendered without it
  if (!canManageJudgingSync) {
    return (
      <div className="p-6">
        Managing judging sync needs the gavel role.
      </div>
    );
  }

  if (isLoadingEvents) {
    return <Loader />;
  }

  const gavel = status?.gavel;
  const isBusy = busyAction !== null;
  const records = preview?.records;
  const judgingStarted = (preview?.event ?? gavel)?.judging_started ?? false;
  const gavelAdminUrl = status?.gavel_admin_url ?? null;
  const unsentCount = gavel ? gavel.invites.pending + gavel.invites.failed : 0;
  const emailWorker = gavel?.email_worker;
  // judges whose link is queued; the worker counts batches, which can hold several
  const invitesWaiting = gavel?.invites.queued ?? 0;
  const removedCount = records
    ? [...records.projects, ...records.judges].filter(r => r.status === 'removed').length
    : 0;

  return (
    <main className="p-6 flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-3xl">Judging Sync</h1>
        <div className="flex-1" />
        <select
          className="border border-gray-300 rounded-md px-3 py-2 text-sm"
          value={eventId}
          onChange={e => setEventId(e.target.value)}
          disabled={isBusy}
        >
          {events?.map((event: Event) => (
            <option key={event.id} value={event.id}>
              {event.name}
              {event.is_active ? ' (active)' : ''}
            </option>
          ))}
        </select>
      </div>

      <p className="text-sm text-gray-600 max-w-3xl">
        Sends this event&apos;s projects (with their table locations) and judges
        to Gavel, the judging app. Syncing again updates what&apos;s there
        rather than creating duplicates. Projects or judges edited by hand in
        Gavel are left alone until they&apos;re unlocked there.
      </p>

      <section className="rounded-[10px] shadow bg-white p-6 flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Currently in Gavel</h2>
        {isLoadingStatus ? (
          <Loader />
        ) : statusError ? (
          <div className="text-sm text-red-600">
            Couldn&apos;t load Gavel status: {getApiErrorMessage(statusError)}
          </div>
        ) : gavel ? (
          <div className="flex flex-wrap gap-8 text-sm">
            <div>
              <div className="text-gray-500">Last synced</div>
              <div className="text-lg">{formatDate(gavel.last_synced)}</div>
            </div>
            <div>
              <div className="text-gray-500">Projects (active / total)</div>
              <div className="text-lg">
                {gavel.projects.active} / {gavel.projects.total}
              </div>
            </div>
            <div>
              <div className="text-gray-500">Judges (active / total)</div>
              <div className="text-lg">
                {gavel.judges.active} / {gavel.judges.total}
              </div>
            </div>
            <div>
              <div className="text-gray-500">Locked by manual edits</div>
              <div className="text-lg">
                {gavel.projects.locked + gavel.judges.locked}
              </div>
            </div>
            <div>
              <div className="text-gray-500">Login links</div>
              <div className="text-lg">
                {gavel.invites.sent} sent
                {gavel.invites.queued > 0 && `, ${gavel.invites.queued} queued`}
                {gavel.invites.pending > 0 && `, ${gavel.invites.pending} not sent`}
                {gavel.invites.failed > 0 && (
                  <span className="text-red-600">, {gavel.invites.failed} failed</span>
                )}
              </div>
            </div>
            <div>
              <div className="text-gray-500">Judging</div>
              <div className="flex items-center gap-2 text-lg">
                {gavel.archived ? (
                  <span className="text-gray-500">Archived</span>
                ) : gavel.closed ? (
                  <span className="text-amber-700">Closed</span>
                ) : (
                  <span className="text-green-700">Open</span>
                )}
                {!gavel.archived &&
                  (gavel.closed ? (
                    <button
                      className={stateButton}
                      onClick={() =>
                        handleState(
                          { closed: false },
                          'Judging is open.',
                          `Open judging for this event? Judges can start voting, and syncs will stop disabling projects and judges.`
                        )
                      }
                      disabled={isBusy}
                    >
                      Open
                    </button>
                  ) : (
                    <button
                      className={stateButton}
                      onClick={() =>
                        handleState({ closed: true }, 'Judging is closed.')
                      }
                      disabled={isBusy}
                    >
                      Close
                    </button>
                  ))}
                <button
                  className={stateButton}
                  onClick={() =>
                    gavel.archived
                      ? handleState(
                          { archived: false },
                          'Unarchived. Judging stays closed until you open it.'
                        )
                      : handleState(
                          { archived: true },
                          'Archived.',
                          "Archive this event in Gavel? Judging closes and judges' login links stop working. You can unarchive it later."
                        )
                  }
                  disabled={isBusy}
                >
                  {gavel.archived ? 'Unarchive' : 'Archive'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-sm text-gray-600">
            This event hasn&apos;t been synced to Gavel yet.
          </div>
        )}

        {gavel?.closed && !gavel.archived && (
          <div className="rounded-md border border-gray-300 bg-gray-50 p-4 text-sm text-gray-800">
            Judging is closed for this event, so judges can log in but not vote.
            Open it when judging should start.
          </div>
        )}
        {gavel?.archived && (
          <div className="rounded-md border border-gray-300 bg-gray-50 p-4 text-sm text-gray-800">
            This event is archived: judges&apos; login links no longer work, and
            it can&apos;t be synced. Unarchive it to make changes.
          </div>
        )}
        {emailWorker?.up === false &&
          (invitesWaiting > 0 || (emailWorker.queued ?? 0) > 0) && (
          <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            Gavel&apos;s email worker isn&apos;t running, so{' '}
            {invitesWaiting > 0
              ? `${invitesWaiting} ${invitesWaiting === 1 ? 'login link is' : 'login links are'}`
              : 'emails are'}{' '}
            waiting to be sent. Start the worker (see Gavel&apos;s runbook) and
            they&apos;ll go out.
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            className="bg-white border border-[#1677FF] text-[#1677FF] px-4 py-2 rounded-md text-sm hover:bg-blue-50 transition-all disabled:opacity-50"
            onClick={runPreview}
            disabled={isBusy || isPreviewing || !eventId}
          >
            {isPreviewing ? 'Refreshing…' : 'Refresh'}
          </button>
          <button
            className="bg-[#1677FF] text-white px-4 py-2 rounded-md text-sm hover:bg-[#0066F5] transition-all disabled:opacity-50"
            onClick={() => handleSync()}
            disabled={isBusy || !eventId || !!gavel?.archived}
          >
            {busyAction === 'sync' ? 'Syncing…' : 'Sync now'}
          </button>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={sendInvites}
              onChange={e => setSendInvites(e.target.checked)}
              disabled={isBusy}
            />
            Email login links to newly added judges
          </label>
          <button
            className="bg-white border border-gray-300 text-gray-800 px-4 py-2 rounded-md text-sm hover:bg-gray-50 transition-all disabled:opacity-50"
            onClick={() => handleInvites({ only: 'unsent' })}
            disabled={isBusy || !unsentCount || !!gavel?.archived}
            title="Email login links to judges who haven't been sent one, or whose last one failed"
          >
            {busyAction === 'invite'
              ? 'Sending…'
              : `Send login links to unsent (${unsentCount})`}
          </button>
          <div className="flex-1" />
          <button
            className="bg-red-600 text-white px-4 py-2 rounded-md text-sm hover:bg-red-700 transition-all disabled:opacity-50"
            onClick={handleClear}
            disabled={isBusy || !eventId || !gavel}
          >
            {busyAction === 'clear' ? 'Clearing…' : 'Clear Gavel data'}
          </button>
        </div>
      </section>

      <section className="rounded-[10px] shadow bg-white p-6 flex flex-col gap-4">
        <h2 className="text-xl font-semibold">What a sync would change</h2>
        {previewError ? (
          <div className="text-sm text-red-600">
            Couldn&apos;t preview the sync: {previewError}
          </div>
        ) : !preview ? (
          isPreviewing ? <Loader /> : null
        ) : (
          <>
            <p className="text-sm text-gray-600">
              A preview of syncing now. Nothing has been changed in Gavel yet.
              Fix projects and judges in RH.world, then refresh.
            </p>
            {judgingStarted && (
              <div className="rounded-md border border-blue-300 bg-blue-50 p-4 text-sm text-blue-900">
                Judging has started, so syncing won&apos;t disable anything. New
                and changed projects and judges are still synced. Disable
                anything that should be removed by hand in{' '}
                {gavelAdminUrl ? (
                  <a
                    href={gavelAdminUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    Gavel&apos;s admin
                  </a>
                ) : (
                  "Gavel's admin"
                )}
                .
              </div>
            )}
            {removedCount > 0 && (
              <div className="rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-900">
                Syncing will disable {removedCount}{' '}
                {removedCount === 1 ? 'record' : 'records'} marked Removed
                below. Check them before syncing.
              </div>
            )}
            <SyncResultTable result={preview} />
            {records ? (
              <>
                <ProjectRecords records={records.projects} gavelAdminUrl={gavelAdminUrl} />
                <JudgeRecords
                  records={records.judges}
                  gavelAdminUrl={gavelAdminUrl}
                  onInvite={externalId => handleInvites({ external_ids: [externalId] })}
                  inviting={invitingJudges}
                  disabled={isBusy}
                />
              </>
            ) : (
              // Gavel doesn't report per-record changes yet
              !!preview.skipped_projects.length && (
                <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm">
                  <p className="font-semibold text-amber-900">
                    {preview.skipped_projects.length}{' '}
                    {preview.skipped_projects.length === 1
                      ? 'project is'
                      : 'projects are'}{' '}
                    left out of judging
                  </p>
                  <ul className="mt-2 list-disc pl-5 text-amber-900">
                    {preview.skipped_projects.map(project => (
                      <li key={project.external_id}>
                        {project.name || 'Untitled project'}: {project.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            )}
          </>
        )}
      </section>

      <Dialog
        open={pendingDeactivations !== null}
        onClose={() => setPendingDeactivations(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Disable these in Gavel?</DialogTitle>
        <DialogContent>
          <p className="text-sm text-gray-700">
            Nothing has been synced yet. The sync would disable more projects
            and judges than Gavel allows without approval, and the preview
            didn&apos;t cover all of them (something may have changed since it
            ran). Check the list, then confirm to disable exactly these.
          </p>
          {(['projects', 'judges'] as const).map(kind =>
            pendingDeactivations?.[kind]?.length ? (
              <div key={kind} className="mt-3 text-sm">
                <div className="font-semibold capitalize">{kind}</div>
                <ul className="list-disc pl-5">
                  {pendingDeactivations[kind]?.map(record => (
                    <li key={record.external_id}>
                      {record.name || record.external_id}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null
          )}
        </DialogContent>
        <DialogActions>
          <button
            className="px-4 py-2 rounded-md text-sm text-gray-700 hover:bg-gray-100"
            onClick={() => {
              setPendingDeactivations(null);
              runPreview();
            }}
          >
            Cancel
          </button>
          <button
            className="bg-red-600 text-white px-4 py-2 rounded-md text-sm hover:bg-red-700"
            onClick={() =>
              pendingDeactivations && handleSync(approve(pendingDeactivations))
            }
          >
            Disable and sync
          </button>
        </DialogActions>
      </Dialog>

      <section className="rounded-[10px] shadow bg-white p-6 flex flex-col gap-4">
        <h2 className="text-xl font-semibold">History</h2>
        {status?.history.length ? (
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="py-2 pr-4 font-semibold">When</th>
                <th className="py-2 pr-4 font-semibold">Action</th>
                <th className="py-2 pr-4 font-semibold">By</th>
                <th className="py-2 pr-4 font-semibold">Result</th>
              </tr>
            </thead>
            <tbody>
              {status.history.map((entry: GavelSyncLog) => (
                <tr
                  key={entry.id}
                  className="border-b border-gray-100 align-top"
                >
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {formatDate(entry.created_at)}
                  </td>
                  <td className="py-2 pr-4 capitalize">{entry.action}</td>
                  <td className="py-2 pr-4">{entry.triggered_by ?? '—'}</td>
                  <td
                    className={`py-2 pr-4 ${entry.status === 'error' ? 'text-red-600' : ''}`}
                  >
                    {entry.status === 'error'
                      ? entry.error
                      : describeResult(entry.result)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="text-sm text-gray-600">No syncs yet.</div>
        )}
      </section>
    </main>
  );
}
