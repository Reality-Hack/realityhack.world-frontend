import { Tab } from '@/components/Tab';
import { useAuth } from '@/contexts/AuthContext';
import { useNeedsDirectoryChoice } from '@/components/team-formation/directory/hooks';
import { AppLink as Link, useAppPathname } from '@/routing';

export const SETTINGS_DIRECTORY_PATH = '/settings/directory';

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = useAppPathname();
  const { user, status } = useAuth();
  const needsDirectoryChoice = useNeedsDirectoryChoice();
  const onDirectoryTab = pathname === SETTINGS_DIRECTORY_PATH;

  if (status !== 'authenticated') return null;

  return (
    <div className="p-6 pt-8 pl-2">
      <h1 className="text-3xl">Settings</h1>

      {needsDirectoryChoice && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 mt-4 text-sm text-blue-900 border border-blue-200 rounded-lg bg-blue-50">
          <span className="attention-dot" aria-hidden />
          <span className="flex-1 min-w-[14rem]">
            Choose whether to be listed in the team-formation directory and what your card
            shows. You can change this at any time.
          </span>
          {!onDirectoryTab && (
            <Link href={SETTINGS_DIRECTORY_PATH} className="font-medium underline">
              Choose now
            </Link>
          )}
        </div>
      )}

      <div className="py-4">
        <div className="pb-2 flex flex-wrap gap-2 md:flex-row flex-col">
          <Tab href="/settings" isSelected={pathname === '/settings'} title="Profile" />
          {user?.event_rsvp && (
            <Tab
              href={SETTINGS_DIRECTORY_PATH}
              isSelected={onDirectoryTab}
              title="Directory & Team Formation"
              highlight={needsDirectoryChoice && !onDirectoryTab}
            />
          )}
        </div>
        <hr className="dark:border-borderDark" />
      </div>

      {children}
    </div>
  );
}
