import { Tab } from '../../../../components/Tab';
import { useAppPathname } from '@/routing';
import { useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import ApplicationTable from '@/components/admin/applications/ApplicationTable';


export default function Hardware({ children }: { children: any }) {
  const pathname = useAppPathname();
  const { canSendRsvps } = useAuth();
  const isStats = pathname === '/admin/applications/stats';
  const isInvites = pathname === '/admin/applications/invites';
  const pageTitle = useMemo(() => {
    if (isStats) {
      return 'Application Stats';
    }
    if (isInvites) {
      return 'Invites';
    }
    return 'Applications';
  }, [isStats, isInvites]);

  // Without send-rsvps the Invites tab is hidden and the invites route falls
  // back to the applications table.
  const content = !canSendRsvps && !isStats ? <ApplicationTable /> : children;

  return (
    <main>
      <h1 className="text-4xl">
        {pageTitle}
      </h1>
      <div className="py-4">
        <div className="pb-2">
          <Tab
            href="/admin/applications/applications"
            isSelected={!isStats && !isInvites}
            title="Applications"
          ></Tab>
          {canSendRsvps ? (
            <Tab
              href="/admin/applications/invites"
              isSelected={isInvites}
              title="Invites"
            ></Tab>
          ) : null}
          <Tab
            href="/admin/applications/stats"
            isSelected={isStats}
            title="Stats"
          ></Tab>
        </div>
      </div>
      {content}
    </main>
  )
}
