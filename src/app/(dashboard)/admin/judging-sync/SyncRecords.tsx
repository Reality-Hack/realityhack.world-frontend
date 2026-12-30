import { useMemo, useState } from 'react';
import { AppLink as Link } from '@/routing';
import { DateTime } from 'luxon';
import {
  GavelFieldChange,
  GavelInviteStatusEnum,
  GavelJudgeRecord,
  GavelProjectRecord,
  GavelProjectRecordStatusEnum
} from '@/types/models';

type Status = GavelProjectRecordStatusEnum;
type SyncRecord = GavelProjectRecord | GavelJudgeRecord;

// listed in the order rows are sorted: things that need attention first
const STATUSES: { status: Status; label: string; badge: string }[] = [
  { status: 'skipped', label: 'Skipped', badge: 'bg-amber-100 text-amber-900' },
  { status: 'locked', label: 'Locked', badge: 'bg-purple-100 text-purple-900' },
  { status: 'removed', label: 'Removed', badge: 'bg-red-100 text-red-800' },
  {
    status: 'deactivation_blocked',
    label: 'Not removed',
    badge: 'bg-orange-100 text-orange-900'
  },
  { status: 'new', label: 'New', badge: 'bg-green-100 text-green-800' },
  { status: 'changed', label: 'Changed', badge: 'bg-blue-100 text-blue-800' },
  { status: 'synced', label: 'Synced', badge: 'bg-gray-100 text-gray-700' }
];

const statusOrder = (status: Status) =>
  STATUSES.findIndex(s => s.status === status);

const cell = 'py-2 pr-4 align-top';
const linkClass = 'text-[#1677FF] hover:underline';

const FIELD_LABELS: Record<string, string> = {
  name: 'Name',
  location: 'Location',
  description: 'Description',
  email: 'Email'
};

function StatusBadge({ status }: { status: Status }) {
  const meta = STATUSES.find(s => s.status === status);
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${meta?.badge ?? ''}`}
    >
      {meta?.label ?? status}
    </span>
  );
}

function FieldChanges({ changes }: { changes: Record<string, GavelFieldChange> }) {
  const entries = Object.entries(changes);
  if (!entries.length) return null;
  return (
    <ul className="mt-1 space-y-0.5">
      {entries.map(([field, change]) => (
        <li key={field}>
          <span className="text-gray-500">{FIELD_LABELS[field] ?? field}:</span>{' '}
          <span className="line-through text-gray-400">
            {change.from || '(empty)'}
          </span>{' '}
          → {change.to || '(empty)'}
        </li>
      ))}
    </ul>
  );
}

/** Why a record has its status, and what the sync will do about it. */
function Details({
  record,
  gavelAdminUrl
}: {
  record: SyncRecord;
  gavelAdminUrl: string | null;
}) {
  const skippedReason =
    'skipped_reason' in record ? record.skipped_reason : null;
  const hasChanges = Object.keys(record.changes).length > 0;
  let text: string | null = null;
  switch (record.status) {
    case 'new':
      text = 'Will be added to Gavel.';
      break;
    case 'changed':
      text = hasChanges ? null : 'Was removed from Gavel; will be enabled again.';
      break;
    case 'locked':
      text = record.missing
        ? "Edited in Gavel, so it's kept even though RH.world no longer sends it. Unlock it in Gavel to let syncs remove it."
        : 'Edited in Gavel, so syncs leave it alone. Unlock it in Gavel to resume syncing.' +
          (hasChanges ? ' A sync would otherwise change:' : '');
      break;
    case 'removed':
      text = skippedReason
        ? `No longer sent (${skippedReason}), so it will be disabled in Gavel.`
        : 'No longer in RH.world, so it will be disabled in Gavel.';
      break;
    case 'skipped':
      text = `Not sent to Gavel: ${skippedReason ?? 'unknown reason'}.`;
      break;
    case 'deactivation_blocked':
      text =
        `No longer ${skippedReason ? `sent (${skippedReason})` : 'in RH.world'}, ` +
        "but judging has started, so syncs won't disable it. " +
        'Disable it by hand in Gavel if it should be removed.';
      break;
  }
  return (
    <div>
      {text && <div>{text}</div>}
      {record.status === 'deactivation_blocked' && gavelAdminUrl && (
        <a href={gavelAdminUrl} target="_blank" rel="noreferrer" className={linkClass}>
          Open Gavel&apos;s admin
        </a>
      )}
      <FieldChanges changes={record.changes} />
    </div>
  );
}

function StatusFilter({
  records,
  value,
  onChange
}: {
  records: SyncRecord[];
  value: Status | null;
  onChange: (status: Status | null) => void;
}) {
  const counts = new Map<Status, number>();
  records.forEach(r => counts.set(r.status, (counts.get(r.status) ?? 0) + 1));
  const button = (status: Status | null, label: string, count: number) => (
    <button
      key={status ?? 'all'}
      className={`rounded-full border px-3 py-1 text-xs ${
        value === status
          ? 'border-[#1677FF] bg-blue-50 text-[#1677FF]'
          : 'border-gray-300 text-gray-700 hover:bg-gray-50'
      }`}
      onClick={() => onChange(status)}
    >
      {label} ({count})
    </button>
  );
  return (
    <div className="flex flex-wrap gap-2">
      {button(null, 'All', records.length)}
      {STATUSES.filter(s => counts.has(s.status)).map(s =>
        button(s.status, s.label, counts.get(s.status) ?? 0)
      )}
    </div>
  );
}

function useFiltered<T extends SyncRecord>(records: T[]) {
  const [selected, setStatus] = useState<Status | null>(null);
  // a status with no rows left (e.g. after a sync) falls back to all
  const status =
    selected !== null && records.some(r => r.status === selected) ? selected : null;
  const rows = useMemo(
    () =>
      records
        .filter(r => status === null || r.status === status)
        .sort((a, b) => statusOrder(a.status) - statusOrder(b.status)),
    [records, status]
  );
  return { rows, status, setStatus };
}


type RecordsProps<T> = { records: T[]; gavelAdminUrl: string | null };

const INVITE_BADGES: Record<GavelInviteStatusEnum, { label: string; badge: string }> = {
  pending: { label: 'Not sent', badge: 'bg-gray-100 text-gray-700' },
  queued: { label: 'Queued', badge: 'bg-blue-100 text-blue-800' },
  sent: { label: 'Sent', badge: 'bg-green-100 text-green-800' },
  failed: { label: 'Failed', badge: 'bg-red-100 text-red-800' },
  unknown: { label: 'Unknown', badge: 'bg-gray-100 text-gray-500' }
};

// judges that are in Gavel and staying active can be sent a link
const CAN_INVITE: Status[] = ['synced', 'changed', 'locked'];

function Invite({
  record,
  onInvite,
  busy,
  disabled
}: {
  record: GavelJudgeRecord;
  onInvite: (externalId: string) => void;
  busy: boolean;
  disabled: boolean;
}) {
  if (record.status === 'new') {
    return <span className="text-gray-500">After syncing</span>;
  }
  // Gavel still has the old address until the sync runs, so a link sent now
  // would go there
  const emailChanging = 'email' in record.changes;
  const { label, badge } = INVITE_BADGES[record.invite_status];
  const canInvite =
    CAN_INVITE.includes(record.status) &&
    record.invite_status !== 'queued' &&
    !emailChanging;
  return (
    <div className="flex flex-col items-start gap-1">
      <span
        className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${badge}`}
        title={
          record.invite_status === 'unknown'
            ? 'From before invites were tracked; may or may not have been sent'
            : undefined
        }
      >
        {label}
      </span>
      {record.invite_sent_at && (
        <span className="text-xs text-gray-500">
          {DateTime.fromISO(record.invite_sent_at).toLocaleString(
            DateTime.DATETIME_SHORT
          )}
        </span>
      )}
      {record.invite_error && (
        <span className="text-xs text-red-600">{record.invite_error}</span>
      )}
      {emailChanging && (
        <span className="text-xs text-gray-500">
          New email: sync first, then send a new link
        </span>
      )}
      {canInvite && (
        <button
          className={`${linkClass} text-xs disabled:opacity-50`}
          onClick={() => onInvite(record.external_id)}
          disabled={busy || disabled}
        >
          {busy
            ? 'Sending…'
            : record.invite_status === 'pending'
              ? 'Send link'
              : 'Resend link'}
        </button>
      )}
    </div>
  );
}

export function ProjectRecords({ records, gavelAdminUrl }: RecordsProps<GavelProjectRecord>) {
  const { rows, status, setStatus } = useFiltered(records);
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-lg font-semibold">Projects</h3>
      <StatusFilter records={records} value={status} onChange={setStatus} />
      {rows.length ? (
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-gray-200">
              <th className={`${cell} font-semibold`}>Status</th>
              <th className={`${cell} font-semibold`}>Project</th>
              <th className={`${cell} font-semibold`}>Location</th>
              <th className={`${cell} font-semibold`}>Details</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(record => (
              <tr key={record.external_id} className="border-b border-gray-100">
                <td className={cell}>
                  <StatusBadge status={record.status} />
                </td>
                <td className={cell}>
                  {record.team_id ? (
                    <Link href={`/admin/teams/${record.team_id}`} className={linkClass}>
                      {record.name || 'Untitled project'}
                    </Link>
                  ) : (
                    record.name || 'Untitled project'
                  )}
                  {record.team_name && (
                    <div className="text-gray-500">{record.team_name}</div>
                  )}
                </td>
                <td className={cell}>{record.location ?? '—'}</td>
                <td className={cell}>
                  <Details record={record} gavelAdminUrl={gavelAdminUrl} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="text-sm text-gray-600">No projects.</div>
      )}
    </div>
  );
}

export function JudgeRecords({
  records,
  gavelAdminUrl,
  onInvite,
  inviting,
  disabled
}: RecordsProps<GavelJudgeRecord> & {
  onInvite: (externalId: string) => void;
  inviting: Set<string>;
  disabled: boolean;
}) {
  const { rows, status, setStatus } = useFiltered(records);
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-lg font-semibold">Judges</h3>
      <StatusFilter records={records} value={status} onChange={setStatus} />
      {rows.length ? (
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-gray-200">
              <th className={`${cell} font-semibold`}>Status</th>
              <th className={`${cell} font-semibold`}>Judge</th>
              <th className={`${cell} font-semibold`}>Company</th>
              <th className={`${cell} font-semibold`}>Login link</th>
              <th className={`${cell} font-semibold`}>Details</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(record => (
              <tr key={record.external_id} className="border-b border-gray-100">
                <td className={cell}>
                  <StatusBadge status={record.status} />
                </td>
                <td className={cell}>
                  {record.email ? (
                    <Link
                      href={`/admin/rsvp/judges?search=${encodeURIComponent(record.email)}`}
                      className={linkClass}
                    >
                      {record.name || record.email}
                    </Link>
                  ) : (
                    record.name || 'Unknown judge'
                  )}
                  {record.email && (
                    <div className="text-gray-500">{record.email}</div>
                  )}
                </td>
                <td className={cell}>{record.sponsor_company ?? '—'}</td>
                <td className={cell}>
                  <Invite
                    record={record}
                    onInvite={onInvite}
                    busy={inviting.has(record.external_id)}
                    disabled={disabled}
                  />
                </td>
                <td className={cell}>
                  <Details record={record} gavelAdminUrl={gavelAdminUrl} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="text-sm text-gray-600">No judges.</div>
      )}
    </div>
  );
}
