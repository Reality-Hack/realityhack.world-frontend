import { createBrowserRouter, Outlet } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import AuthContent from '@/components/AuthContent';
import Loader from '@/components/Loader';
import RouteAccessGate from '@/components/RouteAccessGate';

// Eagerly loaded (small, always needed)
import SignIn from '@/app/signin/page';
import Dashboard from '@/app/page';

// Layouts (kept as children-based wrappers; Outlet is passed as children)
import WorkshopsLayout from '@/app/(dashboard)/workshops/layout';
import HardwareLayout from '@/app/(dashboard)/hardware/layout';
import TeamFormationLayout from '@/app/(dashboard)/team-formation/layout';
import SettingsLayout from '@/app/(dashboard)/settings/layout';
import AdminLayout from '@/app/(dashboard)/admin/layout';
import AdminSponsorsLayout from '@/app/(dashboard)/admin/sponsors/layout';
import AdminHardwareLayout from '@/app/(dashboard)/admin/hardware/layout';
import AdminRsvpLayout from '@/app/(dashboard)/admin/rsvp/layout';
import AdminUsersLayout from '@/app/(dashboard)/admin/users/layout';
import AdminEventsLayout from '@/app/(dashboard)/admin/events/[id]/layout';
const AdminApplicationsLayout = lazy(() => import('@/app/(dashboard)/admin/applications/layout'));

// Lazy-loaded pages
const ApplyPage = lazy(() => import('@/app/apply/page'));
const JudgeApp = lazy(() => import('@/app/apply/judge/page'));
const MentorApp = lazy(() => import('@/app/apply/mentor/page'));
const RsvpForm = lazy(() => import('@/app/rsvp/[...slug]/page'));

const SchedulePage = lazy(() => import('@/app/(dashboard)/schedule/page'));
const TracksPage = lazy(() => import('@/app/(dashboard)/tracks/page'));
const ResourcesPage = lazy(() => import('@/app/(dashboard)/resources/page'));
const ShowcasePage = lazy(() => import('@/app/(dashboard)/showcase/page'));
const SettingsPage = lazy(() => import('@/app/(dashboard)/settings/page'));
const SettingsDirectoryPage = lazy(() => import('@/app/(dashboard)/settings/directory/page'));
const LighthousesPage = lazy(() => import('@/app/(dashboard)/lighthouses/page'));
const TeamPage = lazy(() => import('@/app/(dashboard)/team/page'));
const GuidePage = lazy(() => import('@/app/(dashboard)/guide/page'));
const HelpPage = lazy(() => import('@/app/(dashboard)/help/page'));
const MentorsPage = lazy(() => import('@/app/(dashboard)/mentors/page'));
const SponsorPage = lazy(() => import('@/app/(dashboard)/sponsor/page'));
const JudgingSyncPage = lazy(() => import('@/app/(dashboard)/admin/judging-sync/page'));

const WorkshopsSchedule = lazy(() => import('@/app/(dashboard)/workshops/schedule/page'));
const WorkshopsMySchedule = lazy(() => import('@/app/(dashboard)/workshops/my-schedule/page'));

const HardwareIndex = lazy(() => import('@/app/(dashboard)/hardware/page'));
const HardwareRequest = lazy(() => import('@/app/(dashboard)/hardware/request/page'));
const HardwareRequested = lazy(() => import('@/app/(dashboard)/hardware/requested/page'));

const TeamFormationHackersMet = lazy(() => import('@/app/(dashboard)/team-formation/hackers-met/page'));
const TeamFormationFind = lazy(() => import('@/app/(dashboard)/team-formation/find/page'));
const TeamFormationMyCard = lazy(() => import('@/app/(dashboard)/team-formation/my-card/page'));
const TeamFormationInterests = lazy(() => import('@/app/(dashboard)/team-formation/interests/page'));

const AdminDashboard = lazy(() => import('@/app/(dashboard)/admin/page'));
const AdminCheckin = lazy(() => import('@/app/(dashboard)/admin/checkin/page'));
const AdminEvents = lazy(() => import('@/app/(dashboard)/admin/events/page'));
const AdminEventsDetailIndex = lazy(() => import('@/app/(dashboard)/admin/events/[id]/page'));
const AdminEventsDetails = lazy(() => import('@/app/(dashboard)/admin/events/[id]/details/page'));
const AdminEventsApplicationQuestions = lazy(
  () => import('@/app/(dashboard)/admin/events/[id]/application-questions/page'),
);
const AdminEventsRsvpQuestions = lazy(
  () => import('@/app/(dashboard)/admin/events/[id]/rsvp-questions/page'),
);
const AdminEventsTeamFormation = lazy(
  () => import('@/app/(dashboard)/admin/events/[id]/team-formation/page'),
);
const AdminEventsPrizes = lazy(() => import('@/app/(dashboard)/admin/events/[id]/prizes/page'));
const AdminEventsSponsors = lazy(
  () => import('@/app/(dashboard)/admin/events/[id]/sponsors/page'),
);
const AdminMarkdown = lazy(() => import('@/app/(dashboard)/admin/markdown/page'));
const AdminWorkshops = lazy(() => import('@/app/(dashboard)/admin/workshops/page'));
const AdminTeams = lazy(() => import('@/app/(dashboard)/admin/teams/page'));
const AdminTeamDetail = lazy(() => import('@/app/(dashboard)/admin/teams/[id]/page'));
const AdminSponsors = lazy(() => import('@/app/(dashboard)/admin/sponsors/page'));
const AdminSponsorDetail = lazy(() => import('@/app/(dashboard)/admin/sponsors/[id]/page'));

const AdminHardwareIndex = lazy(() => import('@/app/(dashboard)/admin/hardware/page'));
const AdminHardwareRequests = lazy(() => import('@/app/(dashboard)/admin/hardware/requests/page'));
const AdminHardwareCheckout = lazy(() => import('@/app/(dashboard)/admin/hardware/checkout/page'));

const AdminRsvpParticipants = lazy(() => import('@/app/(dashboard)/admin/rsvp/participants/page'));
const AdminRsvpMentors = lazy(() => import('@/app/(dashboard)/admin/rsvp/mentors/page'));
const AdminRsvpJudges = lazy(() => import('@/app/(dashboard)/admin/rsvp/judges/page'));
const AdminRsvpVolunteers = lazy(() => import('@/app/(dashboard)/admin/rsvp/volunteers/page'));
const AdminRsvpSponsors = lazy(() => import('@/app/(dashboard)/admin/rsvp/sponsors/page'));
const AdminRsvpOrganizers = lazy(() => import('@/app/(dashboard)/admin/rsvp/organizers/page'));

const AdminApplicationsPage = lazy(() => import('@/app/(dashboard)/admin/applications/ApplicationsPage'))

const AdminInvitesPage = lazy(() => import('@/app/(dashboard)/admin/applications/AdminInvitesPage'))
const AdminApplicationStatsPage = lazy(() => import('@/app/(dashboard)/admin/applications/ApplicationStatsPage'))

const AdminUsersParticipants = lazy(() => import('@/app/(dashboard)/admin/users/participants/page'));
const AdminUsersMentors = lazy(() => import('@/app/(dashboard)/admin/users/mentors/page'));
const AdminUsersJudges = lazy(() => import('@/app/(dashboard)/admin/users/judges/page'));

const Loading = () => <Loader />;

/** Root layout — replaces src/app/layout.tsx. */
function RootLayout() {
  return (
    <AuthContent>
      <RouteAccessGate>
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </RouteAccessGate>
    </AuthContent>
  );
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'signin', element: <SignIn /> },
      { path: 'apply', element: <ApplyPage /> },
      { path: 'apply/judge', element: <JudgeApp /> },
      { path: 'apply/mentor', element: <MentorApp /> },
      { path: 'rsvp/*', element: <RsvpForm /> },

      // Simple dashboard pages
      { path: 'schedule', element: <SchedulePage /> },
      { path: 'tracks', element: <TracksPage /> },
      { path: 'resources', element: <ResourcesPage /> },
      { path: 'showcase', element: <ShowcasePage /> },
      // Settings (tabbed layout)
      {
        path: 'settings',
        element: <SettingsLayout><Outlet /></SettingsLayout>,
        children: [
          { index: true, element: <SettingsPage /> },
          { path: 'directory', element: <SettingsDirectoryPage /> },
        ],
      },
      { path: 'lighthouses', element: <LighthousesPage /> },
      { path: 'team', element: <TeamPage /> },
      { path: 'guide', element: <GuidePage /> },
      { path: 'help', element: <HelpPage /> },
      { path: 'mentors', element: <MentorsPage /> },
      { path: 'sponsor', element: <SponsorPage /> },

      // Workshops (tabbed layout)
      {
        path: 'workshops',
        element: <WorkshopsLayout><Outlet /></WorkshopsLayout>,
        children: [
          { path: 'schedule', element: <WorkshopsSchedule /> },
          { path: 'my-schedule', element: <WorkshopsMySchedule /> },
        ],
      },

      // Hardware (tabbed layout)
      {
        path: 'hardware',
        element: <HardwareLayout><Outlet /></HardwareLayout>,
        children: [
          { index: true, element: <HardwareIndex /> },
          { path: 'request', element: <HardwareRequest /> },
          { path: 'requested', element: <HardwareRequested /> },
        ],
      },

      // Team formation (tabbed layout)
      {
        path: 'team-formation',
        element: <TeamFormationLayout><Outlet /></TeamFormationLayout>,
        children: [
          { path: 'find', element: <TeamFormationFind /> },
          { path: 'hackers-met', element: <TeamFormationHackersMet /> },
          { path: 'my-card', element: <TeamFormationMyCard /> },
          { path: 'interests', element: <TeamFormationInterests /> },
        ],
      },

      // Admin (EventParticipantsProvider wrapper)
      {
        path: 'admin',
        element: <AdminLayout><Outlet /></AdminLayout>,
        children: [
          { index: true, element: <AdminDashboard /> },
          { path: 'checkin', element: <AdminCheckin /> },
          { path: 'events', element: <AdminEvents /> },
          {
            path: 'events/:id',
            element: (
              <AdminEventsLayout>
                <Outlet />
              </AdminEventsLayout>
            ),
            children: [
              { index: true, element: <AdminEventsDetailIndex /> },
              { path: 'details', element: <AdminEventsDetails /> },
              {
                path: 'application-questions',
                element: <AdminEventsApplicationQuestions />,
              },
              { path: 'rsvp-questions', element: <AdminEventsRsvpQuestions /> },
              { path: 'team-formation', element: <AdminEventsTeamFormation /> },
              { path: 'prizes', element: <AdminEventsPrizes /> },
              { path: 'sponsors', element: <AdminEventsSponsors /> },
            ],
          },
          { path: 'judging-sync', element: <JudgingSyncPage /> },
          { path: 'markdown', element: <AdminMarkdown /> },
          { path: 'workshops', element: <AdminWorkshops /> },
          { path: 'teams', element: <AdminTeams /> },
          { path: 'teams/:id', element: <AdminTeamDetail /> },
          {
            path: 'sponsors',
            element: <AdminSponsorsLayout><Outlet /></AdminSponsorsLayout>,
            children: [
              { index: true, element: <AdminSponsors /> },
              { path: ':id', element: <AdminSponsorDetail /> },
            ],
          },
          // Admin hardware (tabbed layout)
          {
            path: 'hardware',
            element: <AdminHardwareLayout><Outlet /></AdminHardwareLayout>,
            children: [
              { index: true, element: <AdminHardwareIndex /> },
              { path: 'requests', element: <AdminHardwareRequests /> },
              { path: 'checkout', element: <AdminHardwareCheckout /> },
            ],
          },

          // Admin RSVP (tabbed layout)
          {
            path: 'rsvp',
            element: <AdminRsvpLayout><Outlet /></AdminRsvpLayout>,
            children: [
              { path: 'participants', element: <AdminRsvpParticipants /> },
              { path: 'mentors', element: <AdminRsvpMentors /> },
              { path: 'judges', element: <AdminRsvpJudges /> },
              { path: 'volunteers', element: <AdminRsvpVolunteers /> },
              { path: 'sponsors', element: <AdminRsvpSponsors /> },
              { path: 'organizers', element: <AdminRsvpOrganizers /> },
            ],
          },

          // Admin applications (tabbed layout)
          {
            path: 'applications',
            element: <AdminApplicationsLayout><Outlet /></AdminApplicationsLayout>,
            children: [
              { path: 'applications', element: <AdminApplicationsPage /> },
              { path: 'invites', element: <AdminInvitesPage /> },
              { path: 'stats', element: <AdminApplicationStatsPage /> },
            ],
          },

          // Admin users (tabbed layout)
          {
            path: 'users',
            element: <AdminUsersLayout><Outlet /></AdminUsersLayout>,
            children: [
              { path: 'participants', element: <AdminUsersParticipants /> },
              { path: 'mentors', element: <AdminUsersMentors /> },
              { path: 'judges', element: <AdminUsersJudges /> },
            ],
          },
        ],
      },
    ],
  },
]);
