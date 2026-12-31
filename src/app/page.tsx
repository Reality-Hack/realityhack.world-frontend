import Dropzone from '@/components/Dropzone';
import Loader from '@/components/Loader';
import Modal from '@/components/Modal';
import QRCodeGenerator from '@/components/dashboard/QRCodeGenerator';
import { useAuth } from '@/contexts/AuthContext';
import { useSession } from '@/auth/client';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { fileUpload } from './api/application';
import { patchMe } from './api/attendee';
import { useActiveEventDetails } from '@/hooks/useActiveEventDetails';
import { participationClassLabel } from '@/lib/participationLabels';

type SetupModalProps = {
  toggleOverlay: () => void;
};

export interface AttendeeData {
  id: string;
  first_name: string;
  last_name: string;
  initial_setup: boolean;
  profile_image?: string;
  bio?: string;
}

export default function Dashboard() {
  const { data: session, status } = useSession();
  const {
    user,
    isJudge,
    isMentor,
    isParticipant
   } = useAuth();
  const localInitialSetup = localStorage.getItem('initial_setup');
  const [_isOverlayVisible, setOverlayVisible] = useState(false);

  const toggleOverlay = () => {
    setOverlayVisible(prev => !prev);
  };

  const eventDetails = useActiveEventDetails();

  const isParticipantOrMentor = useMemo(() => isParticipant || isMentor, [isParticipant, isMentor]);


  const WelcomeCopy = useMemo(() => {
    if (isParticipantOrMentor) {
      return (
        <>
        <div className="p-6">
          Now that you&apos;ve RSVP&apos;d to {eventDetails.name}, make sure you
          join our Discord to start chatting with other accepted
          participants, coordinate housing, share resources, and get to know
          each other! We&apos;ll also be running the event and posting
          announcements through Discord!
        </div>
        {eventDetails.discordUrl ? (
          <div className="flex justify-center">
            <a
              href={eventDetails.discordUrl}
              className="mx-auto mt-4 bg-[#4D97E8] px-7 py-2 rounded-full text-white"
              target="_blank"
              rel="noopener noreferrer"
            >
              Join our Discord
            </a>
          </div>
        ) : null}
      </>
      )
    } else {
      return (
        <div className="p-6">
          Now that you&apos;ve RSVP&apos;d to {eventDetails.name}, we look forward to seeing you on{' '}
          {eventDetails.judgingDate} for judging day. Judges should plan to arrive on-site at{' '}
          {eventDetails.judgingStartTime} and be prepared to stay until {eventDetails.judgingEndTime}{' '}
          depending on judging needs. Stay tuned for more
          comprehensive information from our Judging Leads.
        </div>
      )
    }
  }, [eventDetails, isParticipantOrMentor]);

  const gettingToTheHackCopy = useMemo(() => {
    if (isParticipantOrMentor) {
      return (
      <>
        <div className="p-6">
          We know that a 5-day hackathon event can be overwhelming. If you
          have any questions that you want to know the answers to, feel free
          to ask the organizers on Discord in the #questions-to-organizers
          channel!
        </div>
        {eventDetails.discordUrl ? (
          <div className="flex justify-center">
            <a
              href={eventDetails.discordUrl}
              className="mx-auto mt-4 bg-[#4D97E8] px-7 py-2 rounded-full text-white"
              target="_blank"
              rel="noopener noreferrer"
            >
              Join our Discord
            </a>
          </div>
        ) : null}
      </>
      )
    } else {
      return (
        <div className="p-6">
          Stay tuned for more information on where to report for
          Judge Orientation from our Judging Leads.
        </div>
      )
    }
  }, [eventDetails, isParticipantOrMentor]);

  const travelAccomodationsCopy = useMemo(() => {
    if (isParticipantOrMentor) {
      return (
        <>
          <span className="font-bold">
            You should plan to be in Boston on the evening of {eventDetails.arrivalDate}{' '}
            as we begin at {eventDetails.startTime} on {eventDetails.startDate}.
          </span>{' '}
          You can also plan to wrap up by around {eventDetails.endTime}{' '}
          {eventDetails.timezoneAbbreviation} on {eventDetails.endDate}.
          We&apos;ll release our full schedule later but you can use our
          guidelines right now to plan travel. <br /> <br />
        </>
      )
    } else {
      return (
        <>
        {eventDetails.name} runs from {eventDetails.dateRange}.{' '}
        <span className="font-bold">
          However, as a judge, you are only required to attend on {eventDetails.judgingDate}.
        </span>{' '}
        Judges should plan to arrive on-site at {eventDetails.judgingStartTime} and be prepared to stay until{' '}
        {eventDetails.judgingEndTime} depending on judging needs. Stay tuned for more comprehensive information from our Judging Leads.
        </>
      )
    }
  }, [eventDetails, isParticipantOrMentor]);

  return (
    <div className="p-6">
      {status === 'authenticated' ? (
        <>
          <h1 className="text-2xl">Welcome{user?.first_name ? `, ${user.first_name}` : ''}!</h1>
          <hr className="my-4" />
          <div className="w-full pb-6 mb-6 rounded-lg shadow-md">
            <div className="h-2 w-full bg-[#4D97E8] rounded-t-lg" />
            <div className="flex items-center pt-6 pl-6">
              <img src="icons/dashboard/congrats.svg" alt="congrats!" />
              <div className="ml-2 text-xl">CONGRATS!</div>
            </div>
            {WelcomeCopy}
          </div>

          {user?.id && user?.event_rsvp?.participation_class && (
            <div className="p-4 w-full bg-gradient-to-br from-[#59BFDC] to-[#3C60F9] rounded-[10px] shadow mb-6">
              <div className="grid px-8 py-4 md:grid-cols-2 gap-x-2">
                <div className="flex flex-col items-center justify-center">
                  {user.id && (
                    <QRCodeGenerator value={user.id} />
                  )}
                  <div className="pt-2 pb-4 text-white">
                    <span>{user.first_name}</span>{' '}
                    <span>{user.last_name}</span>
                  </div>
                    <div className="w-32 h-9 bg-neutral-800 rounded-[5px] flex justify-center items-center text-white">
                    {participationClassLabel(user.event_rsvp.participation_class)}
                  </div>
                  <div className="pt-6 pb-4 text-white">
                    Show QR code to check in
                  </div>
                </div>
                <div className="max-w-[330px] mx-auto text-white text-base font-light flex justify-center items-center">
                  When you arrive, show our staff the QR code to get registered
                  and checked in at the event. <br />
                  <br />
                  Please bring valid photo ID with your name and picture.
                </div>
              </div>
            </div>
          )}

          <div className="w-full pb-6 mb-12 rounded-lg shadow-md">
            <div className="h-2 w-full bg-[#4D97E8] rounded-t-lg" />
            <div className="flex items-center pt-6 pl-6">
              <img src="icons/dashboard/home.svg" alt="congrats!" />
              <div className="ml-2 text-xl">GETTING TO THE HACKATHON</div>
            </div>
            {gettingToTheHackCopy}
          </div>

          <div className="w-full pb-6 mb-12 rounded-lg shadow-md h-fit">
            <div className="h-2 w-full bg-[#4D97E8] rounded-t-lg" />
            <div className="flex items-center pt-6 pl-6">
              <img src="icons/dashboard/airplane.svg" alt="congrats!" />
              <div className="ml-2 text-xl">TRAVEL & ACCOMODATIONS</div>
            </div>
            <div className="grid px-8 py-4 md:grid-cols-2 gap-x-2">
              <div className="p-6">
                Have you booked travel and accommodations yet? <br /> <br />
                {travelAccomodationsCopy}
              </div>
              <div className="p-6 border-t md:border-l md:border-t-0">
                <span className="font-bold">
                  We recommend booking now to get the best prices and take advantage of our discounts.
                </span>{' '}
                The longer you wait, the more expensive it may become.
                {!isJudge && (
                  <>
                    {' '}
                    You can even coordinate with other participants through our
                    Discord to lower your costs.
                  </>
                )}
                {eventDetails.discountsPageUrl ? (
                  <>
                    <br /> <br />
                    <span className="font-bold">
                      We have discounts!
                    </span>{' '}
                    <a
                      href={eventDetails.discountsPageUrl}
                      className="text-[#4D97E8] hover:underline"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Check this Notion page
                    </a> to keep up to date on all of our available accommodations discounts
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </>
      ) : (
        <Loader />
      )}
    </div>
  );
}
