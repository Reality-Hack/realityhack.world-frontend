import { useState } from 'react';
import { Box, Modal } from '@mui/material';
import { toast } from 'sonner';
import QRCodeReader from '@/components/admin/QRCodeReader';
import AppButton from '@/components/common/AppButton';
import { TextAreaInput } from '@/components/Inputs';
import {
  connectionsCreate,
  teamFormationPeopleRetrieve
} from '@/types/endpoints';
import { DirectoryCard } from '@/types/models';
import ProfileCardView from './ProfileCardView';
import { useRefreshConnections } from './hooks';
import { UUID_PATTERN, fullName } from './profileFields';

const modalStyle = {
  position: 'absolute' as const,
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 'min(92vw, 30rem)',
  maxHeight: '90vh',
  overflowY: 'auto' as const,
  bgcolor: 'background.paper',
  borderRadius: 2,
  boxShadow: 24,
  p: 3
};

type ScanState =
  | { step: 'scanning' }
  | { step: 'loading' }
  | { step: 'found'; card: DirectoryCard }
  | { step: 'error'; message: string };

/** "Scan a badge" button: scan someone's badge QR code, see their card, add them. */
export default function ScanToConnect() {
  const refreshConnections = useRefreshConnections();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<ScanState>({ step: 'scanning' });
  const [note, setNote] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  // Remount the scanner for every new scan.
  const [scanId, setScanId] = useState(0);

  const restart = () => {
    setState({ step: 'scanning' });
    setNote('');
    setScanId(id => id + 1);
  };

  const close = () => {
    setOpen(false);
    restart();
  };

  const handleScan = async (value: string) => {
    const attendeeId = value.trim();
    if (!UUID_PATTERN.test(attendeeId)) {
      setState({
        step: 'error',
        message: "That QR code isn't a Reality Hack badge."
      });
      return;
    }
    setState({ step: 'loading' });
    try {
      const card = await teamFormationPeopleRetrieve(attendeeId);
      setState({ step: 'found', card });
    } catch {
      setState({
        step: 'error',
        message: "We couldn't find this badge for the current event."
      });
    }
  };

  const add = async (card: DirectoryCard) => {
    setIsAdding(true);
    try {
      await connectionsCreate({ attendee: card.attendee_id, note });
      await refreshConnections();
      toast.success(`${fullName(card)} was added to your contacts.`);
      close();
    } catch {
      toast.error(`Couldn't add ${fullName(card)}. Please try again.`);
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <>
      <AppButton size="small" onClick={() => setOpen(true)}>
        Scan a badge
      </AppButton>
      <Modal open={open} onClose={close} aria-labelledby="scan-badge-title">
        <Box sx={modalStyle}>
          <h2 id="scan-badge-title" className="mb-3 text-xl font-semibold">
            Scan a badge
          </h2>

          {state.step === 'scanning' && (
            <>
              <p className="mb-3 text-sm text-gray-600">
                Point your camera at the QR code on someone&apos;s badge.
              </p>
              <QRCodeReader
                key={scanId}
                uniquifier={`team-formation-${scanId}`}
                onScanSuccess={handleScan}
                displayError
              />
            </>
          )}

          {state.step === 'loading' && (
            <p className="text-gray-600">Looking them up…</p>
          )}

          {state.step === 'error' && (
            <div className="flex flex-col gap-3">
              <p className="text-red-600">{state.message}</p>
              <AppButton size="small" variant="secondary" onClick={restart}>
                Scan again
              </AppButton>
            </div>
          )}

          {state.step === 'found' && (
            <div className="flex flex-col gap-3">
              <ProfileCardView card={state.card} />
              {state.card.connected ? (
                <p className="text-sm text-gray-600">
                  {fullName(state.card)} is already in your contacts.
                </p>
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
                    onChange={e => setNote(e.target.value)}
                    placeholder="Where did you meet? What are they building?"
                    wrapperClassName="relative"
                  />
                </>
              )}
              <div className="flex gap-2">
                {!state.card.connected && (
                  <AppButton
                    size="medium"
                    disabled={isAdding}
                    onClick={() => add(state.card)}
                  >
                    {isAdding ? 'Adding…' : 'Add to my contacts'}
                  </AppButton>
                )}
                <AppButton size="medium" variant="secondary" onClick={restart}>
                  Scan someone else
                </AppButton>
              </div>
            </div>
          )}
        </Box>
      </Modal>
    </>
  );
}
