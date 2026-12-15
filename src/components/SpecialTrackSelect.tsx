import { useState } from 'react';
import { toast } from 'sonner';
import CustomSelectMultipleTyping, { Option } from './CustomSelectMultipleTyping';

interface SpecialTrackSelectProps {
  selectedTracks: string[];
  onChange: (tracks: string[]) => void;
  options: Option[];
  maxSelections?: number;
  labelClass?: string;
  type?: 'track' | 'hardware';
  limitSelection?: boolean;
  disabled?: boolean;
}

export function SpecialTrackSelect({
  selectedTracks,
  onChange,
  options,
  limitSelection = true,
  maxSelections = 2,
  labelClass = '',
  type = 'track',
  disabled = false
}: SpecialTrackSelectProps) {
  const [warning, setWarning] = useState<string>('');

  const handleSelection = (selected: string[]) => {
    if (selected.length > maxSelections) {
      const noun = type === 'track' ? 'track' : 'technology track';
      const message = `Please select up to ${maxSelections} ${noun}${maxSelections === 1 ? '' : 's'}`;
      setWarning(message);
      // The open dropdown covers the inline message, so also surface it as a
      // larger-than-default toast that's hard to miss.
      toast.error(message);
      return;
    }
    setWarning('');
    onChange(selected);
  };

  const label = type === 'track' ? 'TRACKS' : 'TECHNOLOGY TRACKS';

  return (
    <div className="space-y-2">
      <div className={labelClass}>{label} {limitSelection ? `(Select up to ${maxSelections})` : ''}</div>
      <CustomSelectMultipleTyping
        width="100%"
        label={`${type === 'track' ? 'Tracks' : 'Technology Tracks'}`}
        options={options}
        value={selectedTracks}
        onChange={handleSelection}
        disabled={disabled}
      />
      {/* The over-limit selection is rejected, so this uses the shared error style. */}
      {warning && <div className="text-red-500 text-sm">{warning}</div>}
    </div>
  );
}
