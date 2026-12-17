import { useCallback, useMemo, useState } from 'react';
import { LinearProgress } from '@mui/material';
import { toast } from 'sonner';
import { AppLink as Link } from '@/routing';
import { useAuth } from '@/contexts/AuthContext';
import DebouncedInput from '@/components/DebouncedInput';
import AppButton from '@/components/common/AppButton';
import {
  connectionsCreate,
  useTeamFormationDirectoryList
} from '@/types/endpoints';
import {
  DirectoryCard,
  ParticipationClassEnum,
  RecommendedForEnum,
  TeamFormationDirectoryListParams
} from '@/types/models';
import { PARTICIPATION_CLASS_LABELS, PARTICIPATION_ROLE_LABELS } from '@/lib/participationLabels';
import ProfileCardView from '@/components/team-formation/directory/ProfileCardView';
import Pager from '@/components/team-formation/directory/Pager';
import {
  PAGE_SIZE,
  useRefreshConnections
} from '@/components/team-formation/directory/hooks';
import {
  fullName
} from '@/components/team-formation/directory/profileFields';

function Chip({
  selected,
  onClick,
  children
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`px-3 py-1 text-sm border rounded-full transition-all ${
        selected
          ? 'bg-themePrimary text-white border-themePrimary'
          : 'border-gray-300 hover:border-themePrimary'
      }`}
    >
      {children}
    </button>
  );
}

function toggleIn<T>(list: T[], value: T): T[] {
  return list.includes(value)
    ? list.filter(v => v !== value)
    : [...list, value];
}

// Classes worth filtering on; organizers, guardians, etc. rarely opt in.
const CLASS_FILTERS: ParticipationClassEnum[] = ['P', 'M', 'S', 'J'];
const ROLE_FILTERS = Object.keys(
  PARTICIPATION_ROLE_LABELS
) as RecommendedForEnum[];

export default function FindPeople() {
  const { session, user } = useAuth();
  const refreshConnections = useRefreshConnections();
  const [search, setSearch] = useState('');
  const [roles, setRoles] = useState<RecommendedForEnum[]>([]);
  const [classes, setClasses] = useState<ParticipationClassEnum[]>([]);
  const [lookingOnly, setLookingOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState<string | null>(null);

  // Any change to the search or filters starts again from the first page.
  const updateFilters = useCallback(<T,>(set: (value: T) => void, value: T) => {
    set(value);
    setPage(1);
  }, []);

  const filtersActive = !!(
    search ||
    roles.length ||
    classes.length ||
    lookingOnly
  );

  const params = useMemo<TeamFormationDirectoryListParams>(
    () => ({
      ...(search ? { search } : {}),
      ...(roles.length ? { participation_role: roles } : {}),
      ...(classes.length ? { participation_class: classes } : {}),
      ...(lookingOnly ? { looking_for_team: true } : {}),
      page,
      page_size: PAGE_SIZE
    }),
    [search, roles, classes, lookingOnly, page]
  );

  // The directory has no browse-everyone view, so don't ask until there's a search or filter.
  const { data, isLoading } = useTeamFormationDirectoryList(params, {
    swr: {
      enabled: !!session?.access_token && filtersActive,
      keepPreviousData: true
    }
  });
  const people = filtersActive ? data?.results : undefined;
  const count = data?.count ?? 0;

  const onSearch = useCallback(
    (value: string | number) => updateFilters(setSearch, String(value).trim()),
    [updateFilters]
  );
  const isListed = user?.event_rsvp?.directory_listed === true;

  const connect = async (card: DirectoryCard) => {
    setAdding(card.attendee_id);
    try {
      await connectionsCreate({ attendee: card.attendee_id, note: '' });
      await refreshConnections();
      toast.success(`${fullName(card)} was added to your contacts.`);
    } catch {
      toast.error(`Couldn't add ${fullName(card)}. Please try again.`);
    } finally {
      setAdding(null);
    }
  };

  return (
    <div className="flex flex-col gap-4 pb-10">
      <div>
        <h2 className="text-2xl">Find People</h2>
        <p className="text-sm text-gray-600">
          Search by name or pick a filter to find other participants in the directory.
          Connect to add them to People I&apos;ve Met.
        </p>
      </div>

      {user?.event_rsvp && !isListed && (
        <div className="p-3 text-sm text-blue-900 border border-blue-200 rounded-lg bg-blue-50">
          You&apos;re not listed in the directory, so other participants can&apos;t find you
          here.{' '}
          <Link
            href="/team-formation/my-card"
            className="font-medium underline"
          >
            Set up your card
          </Link>{' '}
          to choose what to share.
        </div>
      )}

      <div className="flex flex-col gap-3">
        <DebouncedInput
          type="search"
          value={search}
          onChange={onSearch}
          debounce={300}
          placeholder="Search by name"
          className="w-full px-3 py-2 border border-gray-300 rounded-md outline-0 focus:border-themePrimary"
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-12 text-sm text-gray-500">Role</span>
          {ROLE_FILTERS.map(role => (
            <Chip
              key={role}
              selected={roles.includes(role)}
              onClick={() => updateFilters(setRoles, toggleIn(roles, role))}
            >
              {PARTICIPATION_ROLE_LABELS[role]}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-12 text-sm text-gray-500">Type</span>
          {CLASS_FILTERS.map(pc => (
            <Chip
              key={pc}
              selected={classes.includes(pc)}
              onClick={() => updateFilters(setClasses, toggleIn(classes, pc))}
            >
              {PARTICIPATION_CLASS_LABELS[pc]}
            </Chip>
          ))}
          <span className="mx-1 text-gray-300">|</span>
          <Chip
            selected={lookingOnly}
            onClick={() => updateFilters(setLookingOnly, !lookingOnly)}
          >
            Looking for a team
          </Chip>
        </div>
      </div>

      {!filtersActive ? (
        <p className="py-6 text-center text-gray-500">
          Search by name or pick a role or type above to see people.
        </p>
      ) : isLoading && !people ? (
        <LinearProgress />
      ) : !people?.length ? (
        <p className="py-6 text-center text-gray-500">
          Nobody matches these filters.
        </p>
      ) : (
        <>
          <p className="text-sm text-gray-500">
            {count} {count === 1 ? 'person' : 'people'}
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {people.map(card => {
              const connected = card.connected;
              return (
                <ProfileCardView
                  key={card.attendee_id}
                  card={card}
                  actions={
                    connected ? (
                      <span className="px-3 py-1 text-sm text-gray-500">
                        In contacts
                      </span>
                    ) : (
                      <AppButton
                        size="xs"
                        disabled={adding === card.attendee_id}
                        onClick={() => connect(card)}
                      >
                        {adding === card.attendee_id ? 'Adding…' : 'Connect'}
                      </AppButton>
                    )
                  }
                />
              );
            })}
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
