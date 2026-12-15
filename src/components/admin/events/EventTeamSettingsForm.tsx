import { useState } from 'react';
import { isAxiosError } from 'axios';
import { toast } from 'sonner';
import { Checkbox, FormControlLabel } from '@mui/material';
import { TextInput } from '@/components/Inputs';
import AppButton from '@/components/common/AppButton';
import { useEventsPartialUpdate } from '@/types/endpoints';
import { Event } from '@/types/models';

type EventTeamSettingsFormProps = {
  event: Event;
  onSuccess?: (event: Event) => void;
};

function HelperText({ children }: { children: React.ReactNode }): JSX.Element {
  return <span className="block text-xs text-gray-500">{children}</span>;
}

/** Parses a track selection limit; returns null unless it's a whole number of 0 or more. */
function parseSelectionLimit(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  return Number(trimmed);
}

function getApiErrorMessage(e: unknown): string | null {
  if (!isAxiosError(e) || !e.response?.data || typeof e.response.data !== 'object') {
    return null;
  }
  const [field, messages] = Object.entries(e.response.data as Record<string, unknown>)[0] ?? [];
  if (!field) return null;
  const message = Array.isArray(messages) ? messages[0] : messages;
  return `${field}: ${String(message)}`;
}

function SettingCheckbox({
  checked,
  onChange,
  label,
  help,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  help: string;
}): JSX.Element {
  return (
    <div>
      <FormControlLabel
        control={
          <Checkbox checked={checked} onChange={(e) => onChange(e.target.checked)} size="small" />
        }
        label={label}
      />
      <HelperText>{help}</HelperText>
    </div>
  );
}

/** Event settings for team registration, the team form, and census checks. */
export default function EventTeamSettingsForm({
  event,
  onSuccess,
}: EventTeamSettingsFormProps): JSX.Element {
  const [requireTableForRegistration, setRequireTableForRegistration] = useState(
    event.require_table_for_registration ?? false,
  );
  const [requireTableForCensus, setRequireTableForCensus] = useState(
    event.require_table_for_census ?? false,
  );
  const [pencilsDown, setPencilsDown] = useState(event.pencils_down ?? false);
  // Kept as strings so the inputs can be cleared while typing; parsed on submit.
  const [maxTeamTracks, setMaxTeamTracks] = useState(String(event.max_team_tracks ?? 1));
  const [maxTeamTechnologyTracks, setMaxTeamTechnologyTracks] = useState(
    String(event.max_team_technology_tracks ?? 3),
  );

  const { trigger: updateEvent, isMutating } = useEventsPartialUpdate(event.id ?? '');

  const handleSubmit = async (): Promise<void> => {
    const trackLimit = parseSelectionLimit(maxTeamTracks);
    const technologyTrackLimit = parseSelectionLimit(maxTeamTechnologyTracks);
    if (trackLimit === null || technologyTrackLimit === null) {
      toast.error('Track limits must be whole numbers of 0 or more');
      return;
    }

    try {
      const updated = await updateEvent({
        require_table_for_registration: requireTableForRegistration,
        require_table_for_census: requireTableForCensus,
        max_team_tracks: trackLimit,
        max_team_technology_tracks: technologyTrackLimit,
        pencils_down: pencilsDown,
      });
      toast.success('Team settings updated');
      onSuccess?.(updated);
    } catch (e) {
      console.error(e);
      const apiError = getApiErrorMessage(e);
      toast.error(apiError ? `Failed to update team settings (${apiError})` : 'Failed to update team settings');
    }
  };

  return (
    <div className="flex flex-col gap-4 pb-2">
      <div className="mt-2">
        <h2 className="text-lg">Tables</h2>
      </div>
      <SettingCheckbox
        checked={requireTableForRegistration}
        onChange={setRequireTableForRegistration}
        label="Require a table to register a team"
        help="When enabled, a new team can't be created without picking a table. Existing teams can still be edited without one."
      />
      <SettingCheckbox
        checked={requireTableForCensus}
        onChange={setRequireTableForCensus}
        label="Require a table for census"
        help="When enabled, a table counts toward census preparedness on the admin teams table, and teams without one are flagged. Never blocks saving a team."
      />

      <div className="mt-2">
        <h2 className="text-lg">Team Form</h2>
      </div>
      <SettingCheckbox
        checked={pencilsDown}
        onChange={setPencilsDown}
        label="Pencils down"
        help="When enabled, participants can no longer change their team's table, project name, tracks, technology tracks, or Hardware Hack / Founders Lab / Community Hack. Admins can still edit them from the admin teams page."
      />
      <TextInput
        name="max-team-tracks"
        type="number"
        value={maxTeamTracks}
        onChange={(e) => setMaxTeamTracks(e.target.value)}
        placeholder="1"
      >
        Max Tracks per Team
        <HelperText>How many tracks a team can select on the team form.</HelperText>
      </TextInput>
      <TextInput
        name="max-team-technology-tracks"
        type="number"
        value={maxTeamTechnologyTracks}
        onChange={(e) => setMaxTeamTechnologyTracks(e.target.value)}
        placeholder="3"
      >
        Max Technology Tracks per Team
        <HelperText>How many technology tracks a team can select on the team form.</HelperText>
      </TextInput>

      <div className="flex justify-end gap-2 mt-2">
        <AppButton onClick={() => void handleSubmit()} disabled={isMutating}>
          {isMutating ? 'Saving…' : 'Save'}
        </AppButton>
      </div>
    </div>
  );
}
