import { useCallback, useEffect, useState } from 'react';
import { LinearProgress } from '@mui/material';
import { toast } from 'sonner';
import { AppLink as Link } from '@/routing';
import { useAuth } from '@/contexts/AuthContext';
import DebouncedInput from '@/components/DebouncedInput';
import AppButton from '@/components/common/AppButton';
import { TextAreaInput } from '@/components/Inputs';
import {
  connectionsDestroy,
  connectionsPartialUpdate,
  useConnectionsList
} from '@/types/endpoints';
import { Connection } from '@/types/models';
import ProfileCardView from '@/components/team-formation/directory/ProfileCardView';
import ScanToConnect from '@/components/team-formation/directory/ScanToConnect';
import Pager from '@/components/team-formation/directory/Pager';
import {
  PAGE_SIZE,
  useRefreshConnections
} from '@/components/team-formation/directory/hooks';
import { fullName } from '@/components/team-formation/directory/profileFields';

function ConnectionEntry({
  connection,
  onChanged
}: {
  connection: Connection;
  onChanged: () => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [note, setNote] = useState(connection.note);
  const [isSaving, setIsSaving] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const person = connection.person;
  if (!person || !connection.id) return null;
  const id = connection.id;
  const name = fullName(person);

  const startEditing = () => {
    setNote(connection.note);
    setIsEditing(true);
  };

  const saveNote = async () => {
    setIsSaving(true);
    try {
      await connectionsPartialUpdate(id, { note: note.trim() });
      onChanged();
      setIsEditing(false);
    } catch {
      toast.error('Couldn\u2019t save your note.');
    } finally {
      setIsSaving(false);
    }
  };

  const forget = async () => {
    if (!window.confirm(`Remove ${name} from your contacts?`)) return;
    setIsRemoving(true);
    try {
      await connectionsDestroy(id);
      onChanged();
      toast.success(`${name} was removed from your contacts.`);
    } catch {
      toast.error(`Couldn\u2019t remove ${name}.`);
      setIsRemoving(false);
    }
  };

  return (
    <ProfileCardView
      card={person}
      actions={
        <>
          {!isEditing && (
            <AppButton size="xs" variant="secondary" onClick={startEditing}>
              {connection.note ? 'Edit note' : 'Add note'}
            </AppButton>
          )}
          <AppButton size="xs" variant="secondary" onClick={forget} disabled={isRemoving}>
            Forget
          </AppButton>
        </>
      }
    >
      {isEditing ? (
        <div className="flex flex-col gap-2">
          <TextAreaInput
            name="note"
            rows={3}
            maxLength={500}
            value={note}
            autoFocus
            onChange={e => setNote(e.target.value)}
            ariaLabel={`Your note about ${name}`}
            placeholder="Where did you meet? What are they building?"
            wrapperClassName="relative"
          />
          <div className="flex gap-2">
            <AppButton size="xs" onClick={saveNote} disabled={isSaving}>
              {isSaving ? 'Saving\u2026' : 'Save note'}
            </AppButton>
            <AppButton
              size="xs"
              variant="secondary"
              onClick={() => setIsEditing(false)}
              disabled={isSaving}
            >
              Cancel
            </AppButton>
          </div>
        </div>
      ) : (
        connection.note && (
          <p className="p-2 text-sm text-gray-700 rounded-md bg-gray-50 whitespace-pre-line [overflow-wrap:anywhere]">
            <span className="block text-xs text-gray-500">Your note</span>
            {connection.note}
          </p>
        )
      )}
    </ProfileCardView>
  );
}

export default function HackersMet() {
  const { session } = useAuth();
  const refreshConnections = useRefreshConnections();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useConnectionsList(
    { ...(search ? { search } : {}), page, page_size: PAGE_SIZE },
    { swr: { enabled: !!session?.access_token, keepPreviousData: true } }
  );
  const connections = data?.results ?? [];
  const count = data?.count ?? 0;
  const lastPage = Math.max(1, Math.ceil(count / PAGE_SIZE));

  // Removing the last person on the last page would otherwise leave an empty page.
  useEffect(() => {
    if (data && page > lastPage) setPage(lastPage);
  }, [data, page, lastPage]);

  const onSearch = useCallback((value: string | number) => {
    setSearch(String(value).trim());
    setPage(1);
  }, []);

  return (
    <div className="flex flex-col gap-4 pb-10">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[12rem]">
          <h2 className="text-2xl">People I&apos;ve Met</h2>
          <p className="text-sm text-gray-600">
            Your personal contacts for this event. Add people by scanning their
            badge or from{' '}
            <Link
              href="/team-formation/find"
              className="text-themePrimary hover:text-themePrimaryHover hover:underline"
            >
              Find People
            </Link>
            .
          </p>
        </div>
        <ScanToConnect />
      </div>

      {(count > 0 || search) && (
        <DebouncedInput
          type="search"
          value={search}
          onChange={onSearch}
          debounce={300}
          placeholder="Search your contacts and notes"
          className="w-full px-3 py-2 border border-gray-300 rounded-md outline-0 focus:border-themePrimary"
        />
      )}

      {isLoading && !data ? (
        <LinearProgress />
      ) : !connections.length ? (
        <p className="py-6 text-center text-gray-500">
          {search
            ? 'None of your contacts match that search.'
            : 'No contacts yet. Scan someone\u2019s badge or find people in the directory.'}
        </p>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            {connections.map(connection => (
              <ConnectionEntry
                key={connection.id}
                connection={connection}
                onChanged={() => refreshConnections()}
              />
            ))}
          </div>
          <Pager
            page={page}
            count={count}
            pageSize={PAGE_SIZE}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}
