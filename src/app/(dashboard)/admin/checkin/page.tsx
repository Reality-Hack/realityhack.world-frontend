'use client';
import { useSession } from '@/auth/client';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import CustomSelect from '@/components/CustomSelect';
import { Alert } from '@mui/material';
import BadgeScanModal from '@/components/BadgeScanModal';
import { eventrsvpsPartialUpdate } from '@/types/endpoints';
import { EventRsvp } from '@/types/models';
import { useEventParticipants } from '@/contexts/EventParticipantsContext';
import { useAuth } from '@/contexts/AuthContext';
import { participationClassLabel } from '@/lib/participationLabels';

type ScanResult = {
  rsvp: EventRsvp;
  /** False when they were already checked in; scanning never checks anyone out. */
  checkedInNow: boolean;
};

const CheckmarkIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" className={className}>
    <path
      fill="#43a047"
      d="M32 2C15.431 2 2 15.432 2 32c0 16.568 13.432 30 30 30 16.568 0 30-13.432 30-30C62 15.432 48.568 2 32 2zm-6.975 48-.02-.02-.017.02L11 35.6l7.029-7.164 6.977 7.184 21-21.619L53 21.199 25.025 50z"
    />
  </svg>
);

type AlertState = {
  type: 'success' | 'error' | null;
  message: string;
};

export default function Checkin() {
  const { status } = useSession();
  const { isAdmin, isVolunteer, isOrganizer } = useAuth();
  
  const { 
    eventRsvps, 
    getTotalCount,
    getCheckedInCount,
    participationClassCounts, 
    rsvpByAttendeeId,
    mutateRsvps: mutate
  } = useEventParticipants();

  const [selectedValue, setSelectedValue] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [alert, setAlert] = useState<AlertState>({ type: null, message: '' });

  const selectedAttendee = useMemo(() => 
    selectedValue ? rsvpByAttendeeId(selectedValue) : null
  , [selectedValue, eventRsvps]);

  const canCheckinUsers = isAdmin || isVolunteer || isOrganizer;

  const selectOptions = useMemo(() => 
    eventRsvps?.map((rsvp: EventRsvp) => ({
      value: rsvp.attendee?.id || '',
      label: (
        <div className="flex flex-row items-center justify-start gap-2">
          {rsvp.checked_in_at && <CheckmarkIcon className="w-4 h-4 min-w-4 min-h-4 max-w-4 max-h-4" />}
          {`${rsvp.attendee?.first_name} ${rsvp.attendee?.last_name}`}
        </div>
      )
    })) || []
  , [eventRsvps]);

  // Single alert timeout effect
  useEffect(() => {
    if (!alert.type) return;
    const timeout = setTimeout(() => setAlert({ type: null, message: '' }), 4000);
    return () => clearTimeout(timeout);
  }, [alert.type, alert.message]);

  const handleSelectChange = useCallback((value: string) => {
    setSelectedValue(value);
  }, []);

  // Scanning only checks people in, so scanning the same badge twice is harmless.
  // Checking someone out is a deliberate button press on the selected attendee.
  const handleScan = useCallback(async (attendeeId: string): Promise<ScanResult | null> => {
    const rsvp = rsvpByAttendeeId(attendeeId);
    if (!rsvp?.id) return null;
    setSelectedValue(attendeeId);
    if (rsvp.checked_in_at) return { rsvp, checkedInNow: false };
    await eventrsvpsPartialUpdate(rsvp.id, { checked_in_at: new Date().toISOString() });
    await mutate();
    return { rsvp, checkedInNow: true };
  }, [rsvpByAttendeeId, mutate]);

  const handleCheckin = useCallback(async (attendeeId: string) => {
    const rsvp = rsvpByAttendeeId(attendeeId);
    
    if (!rsvp?.id) {
      setAlert({ type: 'error', message: 'No RSVP found for this attendee.' });
      return;
    }

    setSelectedValue(attendeeId);

    try {
      const isCheckingIn = !rsvp.checked_in_at;
      const newCheckedInAt = isCheckingIn ? new Date().toISOString() : null;
      
      await eventrsvpsPartialUpdate(rsvp.id, {
        checked_in_at: newCheckedInAt
      });
      
      mutate();
      
      setAlert({
        type: 'success',
        message: `${rsvp.attendee?.first_name} ${rsvp.attendee?.last_name} has been ${isCheckingIn ? 'checked in' : 'checked out'}.`
      });
    } catch (error) {
      console.error('Check-in error:', error);
      setAlert({ type: 'error', message: 'Failed to check in user. Please try again.' });
    }
  }, [rsvpByAttendeeId, mutate]);

  if (!canCheckinUsers) {
    return <div>You are not authorized to access this page</div>;
  }

  return (
    <div className="h-screen p-6">
      {status === 'authenticated' && (
        <>
          <h1 className="mb-16 text-2xl">User Check In</h1>
          <hr className="mb-6" />
          <span className="pb-6 text-lg font-medium">Search Participants</span>
          <div className="grid gap-4 lg:grid-cols-2 md:grid-cols-2 sm:grid-cols-1">
            <div className="p-4 max-w-[366px] min-h-[156px] bg-[#F4F4F4] rounded mx-auto sm:mx-0">
              <div className="flex">
                <CustomSelect
                  label="Search by"
                  options={selectOptions}
                  value={selectedValue}
                  onChange={handleSelectChange}
                  search={true}
                />
                <button onClick={() => setIsModalOpen(true)}>
                  <img src="/icons/dashboard/qr.svg" alt="scan QR code" className="mb-3 ml-3" />
                </button>
              </div>
              {selectedAttendee ? (
                <div className="flex items-center h-20 gap-2 pl-4 bg-white rounded">
                  {selectedAttendee.checked_in_at && <CheckmarkIcon className="w-8 h-8" />}
                  <div className="flex flex-col">
                    <p>{selectedAttendee.attendee?.first_name} {selectedAttendee.attendee?.last_name}</p>
                    <div className="w-fit h-5 px-2 bg-neutral-800 rounded-[5px] flex justify-center items-center text-xs mt-2 text-white">
                      {participationClassLabel(selectedAttendee.participation_class || '')}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center h-20 gap-2 pl-4 bg-white rounded">
                  <span>Select or scan a user to continue</span>
                </div>
              )}
              {selectedAttendee && (
                <button
                  onClick={() => handleCheckin(selectedValue)}
                  className="px-4 py-2 mt-4 ml-auto text-white bg-blue-500 rounded font-xs hover:bg-blue-700"
                >
                  <p className="text-sm">
                    {selectedAttendee.checked_in_at ? 'Remove Check In' : 'Check In User'}
                  </p>
                </button>
              )}
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-row items-center justify-center gap-4">
                <div className="flex flex-col items-center px-4 py-2 w-36 h-[72px] bg-white rounded-md shadow border border-black border-opacity-5">
                  <span className="text-sm font-normal text-black text-opacity-90 whitespace-nowrap">
                    Total Attendees
                  </span>
                  <span className="text-2xl font-semibold text-black text-opacity-90">
                    {getTotalCount}
                  </span>
                </div>
                <div className="flex flex-col items-center px-4 py-2 w-36 h-[72px] bg-white rounded-md shadow border border-black border-opacity-5">
                  <span className="text-sm font-normal text-black text-opacity-90 whitespace-nowrap">
                    Checked In
                  </span>
                  <span className="text-2xl font-semibold text-black text-opacity-90">
                    {getCheckedInCount}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-4">
                {Object.entries(participationClassCounts).map(([classType, counts]) => (
                  <div
                    key={classType}
                    className="flex flex-col items-center px-4 py-2 w-36 h-[72px] bg-white rounded-md shadow border border-black border-opacity-5"
                  >
                    <span className="text-sm font-normal text-black text-opacity-90 whitespace-nowrap">
                      {participationClassLabel(classType)}s
                    </span>
                    <span className="text-2xl font-semibold text-black text-opacity-90">
                      {counts.checkedIn}/{counts.total}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <BadgeScanModal<ScanResult>
            open={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title="Scan to check in"
            instructions="Scan each badge in turn; the camera stays on for the next person."
            notFoundMessage="No RSVP found for this badge."
            keepScanning
            onScan={handleScan}
            renderResult={({ rsvp, checkedInNow }) => (
              <div
                className={`flex items-center gap-3 p-3 rounded-lg border ${
                  checkedInNow ? 'border-green-300 bg-green-50' : 'border-amber-300 bg-amber-50'
                }`}
              >
                {checkedInNow && <CheckmarkIcon className="w-8 h-8 shrink-0" />}
                <div className="flex flex-col">
                  <span className="font-medium">
                    {rsvp.attendee?.first_name} {rsvp.attendee?.last_name}
                  </span>
                  <span className="text-sm text-gray-700">
                    {participationClassLabel(rsvp.participation_class)}
                    {' \u00b7 '}
                    {checkedInNow
                      ? 'Checked in'
                      : `Already checked in${
                          rsvp.checked_in_at
                            ? ` at ${new Date(rsvp.checked_in_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
                            : ''
                        }`}
                  </span>
                </div>
              </div>
            )}
          />

          {alert.type && (
            <div className="fixed top-0 left-0 m-4 z-[1001] w-[500px]">
              <Alert severity={alert.type} onClose={() => setAlert({ type: null, message: '' })}>
                {alert.message}
              </Alert>
            </div>
          )}
        </>
      )}
    </div>
  );
}
