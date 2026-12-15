import { useSWRConfig } from 'swr';
import EventTeamSettingsForm from '@/components/admin/events/EventTeamSettingsForm';
import { useAdminEvent } from '@/contexts/AdminEventContext';
import { getEventsGetActiveRetrieveKey } from '@/types/endpoints';

export default function AdminEventTeamFormationPage(): JSX.Element | null {
  const { event, mutateEvent, invalidateEventTabCaches } = useAdminEvent();
  const { mutate } = useSWRConfig();

  if (!event) {
    return null;
  }

  return (
    <div className="max-w-2xl">
      <EventTeamSettingsForm
        // Remount when switching events so the form re-initializes from the new event.
        key={event.id}
        event={event}
        onSuccess={(updated) => {
          void mutateEvent(updated, { revalidate: false });
          void invalidateEventTabCaches();
          // The team form and admin teams table read these settings from the active event.
          void mutate(getEventsGetActiveRetrieveKey());
        }}
      />
    </div>
  );
}
