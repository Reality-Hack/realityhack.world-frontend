import { useCallback } from 'react';
import { useSWRConfig } from 'swr';
import { useAuth } from '@/contexts/AuthContext';
import {
  getConnectionsListKey,
  getTeamFormationDirectoryListKey
} from '@/types/endpoints';

/** Page size for the directory and contacts lists. */
export const PAGE_SIZE = 20;

/**
 * True until an attendee with an RSVP chooses whether to be listed in the
 * team-formation directory. Drives the Settings glimmer and the highlighted
 * "My Card" tab.
 */
export function useNeedsDirectoryChoice(): boolean {
  const { user } = useAuth();
  const rsvp = user?.event_rsvp;
  return (
    !!rsvp &&
    (rsvp.directory_listed === null || rsvp.directory_listed === undefined)
  );
}

const CONNECTION_KEY_PREFIXES: string[] = [
  getConnectionsListKey()[0],
  getTeamFormationDirectoryListKey()[0]
];

/**
 * Revalidates every cached page of the contacts list and the directory (whose
 * cards show whether you've connected) after adding or removing someone.
 */
export function useRefreshConnections() {
  const { mutate } = useSWRConfig();
  return useCallback(
    () =>
      mutate(
        key =>
          Array.isArray(key) &&
          CONNECTION_KEY_PREFIXES.includes(key[0] as string)
      ),
    [mutate]
  );
}
