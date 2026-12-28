import { useState } from 'react';
import { toast } from 'sonner';
import BadgeScanModal, { BadgeScanControls } from '@/components/BadgeScanModal';
import AppButton from '@/components/common/AppButton';
import { TextAreaInput } from '@/components/Inputs';
import { connectionsCreate, teamFormationPeopleRetrieve } from '@/types/endpoints';
import { DirectoryCard } from '@/types/models';
import ProfileCardView from './ProfileCardView';
import { useRefreshConnections } from './hooks';
import { fullName } from './profileFields';

function ScannedPerson({
  card,
  scanAnother,
  close,
}: { card: DirectoryCard } & BadgeScanControls) {
  const refreshConnections = useRefreshConnections();
  const [note, setNote] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const add = async () => {
    setIsAdding(true);
    try {
      await connectionsCreate({ attendee: card.attendee_id, note });
      await refreshConnections();
      toast.success(`${fullName(card)} was added to your contacts.`);
      close();
    } catch {
      toast.error(`Couldn't add ${fullName(card)}. Please try again.`);
      setIsAdding(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <ProfileCardView card={card} />
      {card.connected ? (
        <p className="text-sm text-gray-600">{fullName(card)} is already in your contacts.</p>
      ) : (
        <>
          <label className="text-sm font-medium" htmlFor="scan-note">
            Note (only you can see this)
          </label>
          <TextAreaInput
            id="scan-note"
            name="note"
            rows={2}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Where did you meet? What are they building?"
            wrapperClassName="relative"
          />
        </>
      )}
      <div className="flex gap-2">
        {!card.connected && (
          <AppButton size="medium" disabled={isAdding} onClick={add}>
            {isAdding ? 'Adding…' : 'Add to my contacts'}
          </AppButton>
        )}
        <AppButton size="medium" variant="secondary" onClick={scanAnother}>
          Scan someone else
        </AppButton>
      </div>
    </div>
  );
}

/** "Scan a badge" button: scan someone's badge QR code, see their card, add them. */
export default function ScanToConnect() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <AppButton size="small" onClick={() => setOpen(true)}>
        Scan a badge
      </AppButton>
      <BadgeScanModal<DirectoryCard>
        open={open}
        onClose={() => setOpen(false)}
        // A 404 means the badge isn't attending this event.
        onScan={(attendeeId) => teamFormationPeopleRetrieve(attendeeId).catch(() => null)}
        renderResult={(card, controls) => <ScannedPerson card={card} {...controls} />}
      />
    </>
  );
}
