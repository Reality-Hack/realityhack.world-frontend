import { Tab } from '@/components/Tab';
import { useNeedsDirectoryChoice } from '@/components/team-formation/directory/hooks';
import { useAppPathname } from '@/routing';

export default function TeamFormationLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const pathname = useAppPathname();
  const isTeamFormationInterestsEnabled = import.meta.env.VITE_IS_TEAM_FORMATION_INTERESTS_ENABLED === 'true';
  const needsDirectoryChoice = useNeedsDirectoryChoice();

  return (
    <div className="h-screen p-6 pt-8 pl-2">
      <h1 className="text-3xl">Team Formation</h1>
      <div className="py-4">
        <div className="pb-2 flex flex-wrap gap-2 md:flex-row flex-col">
          <Tab
            href="/team-formation/find"
            isSelected={pathname === '/team-formation/find'}
            title="Find People"
          />
          <Tab
            href="/team-formation/hackers-met"
            isSelected={pathname === '/team-formation/hackers-met'}
            title="People I've Met"
          />
          <Tab
            href="/team-formation/my-card"
            isSelected={pathname === '/team-formation/my-card'}
            title="My Card"
            highlight={needsDirectoryChoice && pathname !== '/team-formation/my-card'}
          />
          {isTeamFormationInterestsEnabled && (
            <Tab
            href="/team-formation/interests"
              isSelected={pathname === '/team-formation/interests'}
              title="My Interests"
            />
          )}
        </div>
        <hr className="dark:border-borderDark" />
      </div>
      {children}
    </div>
  );
}
