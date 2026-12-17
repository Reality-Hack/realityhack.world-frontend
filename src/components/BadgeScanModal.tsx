import { Fragment, ReactNode, useState } from 'react';
import { Box, Modal } from '@mui/material';
import QRCodeReader from '@/components/admin/QRCodeReader';
import AppButton from '@/components/common/AppButton';

/** Badge QR codes contain the attendee id. */
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
  p: 3,
};

export type BadgeScanControls = {
  /** Go back to the camera for another badge. */
  scanAnother: () => void;
  close: () => void;
};

type ScanState<T> =
  | { step: 'scanning' }
  | { step: 'loading' }
  | { step: 'found'; result: T }
  | { step: 'error'; message: string };

type BadgeScanModalProps<T> = {
  open: boolean;
  onClose: () => void;
  /**
   * Called with the attendee id from a valid badge. Resolve to whatever the
   * result view needs, or null when the badge isn't recognised. A rejection
   * shows a generic error.
   */
  onScan: (attendeeId: string) => Promise<T | null>;
  /** What to show for a recognised badge. Remounted for every scan, so its state starts fresh. */
  renderResult: (result: T, controls: BadgeScanControls) => ReactNode;
  title?: string;
  instructions?: string;
  notFoundMessage?: string;
  /**
   * Keep the camera running under the latest result, for scanning a queue of
   * people (e.g. the check-in desk). Otherwise the camera stops on each result.
   */
  keepScanning?: boolean;
};

/**
 * A modal for scanning attendee badges: camera, badge validation, loading and
 * error states, and "scan again". Callers decide what a scan does and shows.
 */
export default function BadgeScanModal<T>({
  open,
  onClose,
  onScan,
  renderResult,
  title = 'Scan a badge',
  instructions = 'Point your camera at the QR code on someone’s badge.',
  notFoundMessage = 'We couldn’t find this badge for the current event.',
  keepScanning = false,
}: BadgeScanModalProps<T>) {
  const [state, setState] = useState<ScanState<T>>({ step: 'scanning' });
  // Remounts the camera (and the result view) for every scan.
  const [scanId, setScanId] = useState(0);

  const scanAnother = () => {
    setState({ step: 'scanning' });
    setScanId((id) => id + 1);
  };

  const close = () => {
    onClose();
    scanAnother();
  };

  const finish = (next: ScanState<T>) => {
    setState(next);
    // In keep-scanning mode the camera restarts straight away under the result.
    if (keepScanning) setScanId((id) => id + 1);
  };

  const handleScan = async (value: string) => {
    const attendeeId = value.trim();
    if (!UUID_PATTERN.test(attendeeId)) {
      finish({ step: 'error', message: 'That QR code isn’t a Reality Hack badge.' });
      return;
    }
    setState({ step: 'loading' });
    try {
      const result = await onScan(attendeeId);
      finish(result === null ? { step: 'error', message: notFoundMessage } : { step: 'found', result });
    } catch {
      finish({ step: 'error', message: 'Something went wrong. Please try again.' });
    }
  };

  const controls: BadgeScanControls = { scanAnother, close };
  const showCamera = state.step === 'scanning' || (keepScanning && state.step !== 'loading');

  return (
    <Modal open={open} onClose={close} aria-labelledby="badge-scan-title">
      <Box sx={modalStyle}>
        <h2 id="badge-scan-title" className="mb-3 text-xl font-semibold">
          {title}
        </h2>

        {state.step === 'loading' && <p className="text-gray-600">Looking them up…</p>}

        {state.step === 'error' && (
          <div className="flex flex-col gap-3 mb-3" role="alert">
            <p className="text-red-600">{state.message}</p>
            {!keepScanning && (
              <AppButton size="small" variant="secondary" onClick={scanAnother}>
                Scan again
              </AppButton>
            )}
          </div>
        )}

        {state.step === 'found' && (
          <div className="mb-3" role="status">
            <Fragment key={scanId}>{renderResult(state.result, controls)}</Fragment>
          </div>
        )}

        {open && showCamera && (
          <>
            <p className="mb-3 text-sm text-gray-600">{instructions}</p>
            <QRCodeReader
              key={scanId}
              uniquifier={`badge-scan-${scanId}`}
              onScanSuccess={handleScan}
              displayError
            />
          </>
        )}

        {keepScanning && (
          <div className="flex justify-end mt-3">
            <AppButton size="small" variant="secondary" onClick={close}>
              Done
            </AppButton>
          </div>
        )}
      </Box>
    </Modal>
  );
}
