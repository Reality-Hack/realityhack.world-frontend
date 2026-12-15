import { useAuth } from '@/contexts/AuthContext';
import { TeamForm } from '@/components/TeamForm/TeamForm';
import { Loader } from '@/components/Loader';
import AppButton from '@/components/common/AppButton';
import { useTeamsRetrieve } from '@/types/endpoints';

function TeamPageShell({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <div className="min-h-screen p-6 flex flex-col items-start">
      <div className="pb-8 w-full">
        <h1 className="text-3xl mb-4 font-semibold">My Team</h1>
        <hr className="w-full mt-2 border-t-2 border-gray-300" />
      </div>
      {children}
    </div>
  );
}

export default function TeamPage(): JSX.Element {
  const { user, isLoading: isUserLoading, refreshUser } = useAuth();
  const teamId = user?.team?.id;

  // The generated hook skips the request while teamId is empty.
  // No focus revalidation: TeamForm resets its form state whenever teamData changes,
  // which would discard in-progress edits.
  const { data: team, error, mutate: refreshTeam } = useTeamsRetrieve(teamId ?? '', {
    swr: { revalidateOnFocus: false },
  });

  if (isUserLoading) {
    return (
      <TeamPageShell>
        <Loader size="h-40" />
      </TeamPageShell>
    );
  }

  if (!teamId) {
    return (
      <TeamPageShell>
        <p className="text-xl">Please register your team first.</p>
      </TeamPageShell>
    );
  }

  if (error) {
    // A 404/403 most likely means the cached user is stale (e.g. an admin removed them from
    // the team or deleted it), so refresh the user rather than retrying the same team.
    const status = error.response?.status;
    const isGone = status === 404 || status === 403;
    return (
      <TeamPageShell>
        <p className="text-red-500 mb-4">
          {isGone
            ? "We couldn't find your team. Please wait a moment and then refresh."
            : 'Something went wrong loading your team.'}
        </p>
        <AppButton onClick={() => void (isGone ? refreshUser() : refreshTeam())}>
          {isGone ? 'Refresh' : 'Try again'}
        </AppButton>
      </TeamPageShell>
    );
  }

  if (!team) {
    return (
      <TeamPageShell>
        <Loader size="h-40" />
      </TeamPageShell>
    );
  }

  return (
    <TeamPageShell>
      <TeamForm teamData={team} teamId={teamId} onSuccess={() => void refreshTeam()} />
    </TeamPageShell>
  );
}
