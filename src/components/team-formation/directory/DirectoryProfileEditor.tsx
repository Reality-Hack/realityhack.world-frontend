import { useEffect, useMemo, useState } from 'react';
import { LinearProgress } from '@mui/material';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { AppLink as Link } from '@/routing';
import AppButton from '@/components/common/AppButton';
import { CheckboxInput, RadioInput, TextAreaInput, TextInput } from '@/components/Inputs';
import { PARTICIPATION_CLASS_LABELS, PARTICIPATION_ROLE_LABELS } from '@/lib/participationLabels';
import {
  teamFormationProfileMePartialUpdate,
  useTeamFormationProfileMeRetrieve,
} from '@/types/endpoints';
import {
  ParticipationClassEnum,
  ShareableProfileFieldEnum,
  TeamFormationProfile,
} from '@/types/models';
import ProfileCardView from './ProfileCardView';
import {
  FieldValues,
  OverridableField,
  SHAREABLE_FIELDS,
  fullName,
  initialFieldValues,
  isOverridable,
  maskCard,
  overridesFromFieldValues,
} from './profileFields';

type Overrides = Partial<Record<OverridableField, string>>;

/** Listing always shows role, so the editor keeps Role ticked while listed. */
function withRoleIfListed(
  fields: Iterable<ShareableProfileFieldEnum>,
  listed: boolean,
): Set<ShareableProfileFieldEnum> {
  const set = new Set(fields);
  if (listed) set.add(ShareableProfileFieldEnum.role);
  return set;
}

function errorMessage(error: unknown): string {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  if (data && typeof data === 'object') {
    return Object.entries(data as Record<string, unknown>)
      .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
      .join('; ');
  }
  return error instanceof Error ? error.message : 'Unknown error';
}

function ListingChoice({
  listed,
  onChange,
}: {
  listed: boolean | null;
  onChange: (listed: boolean) => void;
}) {
  const option = (value: boolean, title: string, description: string) => (
    <RadioInput
      name="directory_listed"
      value={String(value)}
      checked={listed === value}
      onChange={() => onChange(value)}
      label={title}
      description={description}
      wrapperClassName=""
      labelClassName={`flex items-start gap-1 p-3 border rounded-lg cursor-pointer ${
        listed === value ? 'border-themePrimary bg-themePrimary/5' : 'border-gray-200'
      }`}
    />
  );

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-semibold">Directory listing</legend>
      {option(
        true,
        'List me in the directory',
        'Anyone at the event can find you in Find People and add you to their contacts. For hackers, your role and whether you have a team are always shown.',
      )}
      {option(
        false,
        "Don't list me",
        "You won't show up in search. People you meet can still scan your badge QR code to add you.",
      )}
    </fieldset>
  );
}

/**
 * Lets attendees choose whether they're listed and what their card shows.
 * Used on the Settings page and the Team Formation "My Card" tab.
 */
export default function DirectoryProfileEditor({
  showChoicePrompt = true,
}: {
  /** Hide the "make a choice" prompt when the page already shows one. */
  showChoicePrompt?: boolean;
} = {}) {
  const { user, session, refreshUser } = useAuth();
  const hasRsvp = !!user?.event_rsvp;
  const { data: profile, isLoading, error, mutate } = useTeamFormationProfileMeRetrieve({
    swr: { enabled: !!session?.access_token && hasRsvp },
  });

  const [listed, setListed] = useState<boolean | null>(null);
  const [visible, setVisible] = useState<Set<ShareableProfileFieldEnum>>(new Set());
  // What the attendee sees and edits in each input, pre-filled from their RSVP.
  const [values, setValues] = useState<FieldValues>(() => initialFieldValues({}, undefined));
  const [isSaving, setIsSaving] = useState(false);

  const resetFrom = (p: TeamFormationProfile) => {
    setListed(p.directory_listed);
    setVisible(withRoleIfListed(p.visible_fields, p.directory_listed === true));
    setValues(initialFieldValues(p.overrides as Overrides, p.source_values));
  };

  useEffect(() => {
    if (profile) resetFrom(profile);
  }, [profile]);

  const overrides = useMemo(
    () => overridesFromFieldValues(values, profile?.source_values),
    [values, profile?.source_values],
  );

  const preview = useMemo(() => {
    if (!profile?.full_card) return null;
    return maskCard(profile.full_card, listed === true, visible, overrides, profile.source_values);
  }, [profile, listed, visible, overrides]);

  const isDirty = useMemo(() => {
    if (!profile) return false;
    const saved = overridesFromFieldValues(
      initialFieldValues(profile.overrides as Overrides, profile.source_values),
      profile.source_values,
    );
    const sameOverrides = SHAREABLE_FIELDS.every(
      ({ field }) => !isOverridable(field) || overrides[field] === saved[field],
    );
    // Compare against the saved choices as the editor shows them (role ticked
    // while listed), so just opening a listed card doesn't count as a change.
    const savedVisible = withRoleIfListed(profile.visible_fields, profile.directory_listed === true);
    const sameVisible =
      visible.size === savedVisible.size && [...savedVisible].every((f) => visible.has(f));
    return listed !== profile.directory_listed || !sameVisible || !sameOverrides;
  }, [profile, listed, visible, overrides]);

  if (!hasRsvp) {
    return (
      <p className="text-gray-600">
        Your team-formation card becomes available once you&apos;ve RSVPed to the event.
      </p>
    );
  }
  if (isLoading) return <LinearProgress />;
  if (error || !profile) {
    return <p className="text-red-600">Couldn&apos;t load your team-formation card.</p>;
  }

  const toggle = (field: ShareableProfileFieldEnum) => {
    setVisible((current) => {
      const next = new Set(current);
      if (next.has(field)) next.delete(field);
      else next.add(field);
      return next;
    });
  };

  const save = async () => {
    setIsSaving(true);
    try {
      const updated = await teamFormationProfileMePartialUpdate({
        ...(listed !== null ? { directory_listed: listed } : {}),
        visible_fields: SHAREABLE_FIELDS.map(({ field }) => field).filter((f) => visible.has(f)),
        overrides,
      });
      await mutate(updated, { revalidate: false });
      // The Settings glimmer and My Card highlight read directory_listed from /me.
      await refreshUser();
      toast.success('Your card has been saved.');
    } catch (e) {
      toast.error(`Couldn't save your card: ${errorMessage(e)}`);
    } finally {
      setIsSaving(false);
    }
  };

  const sourceValues = profile.source_values;
  const fullCard = profile.full_card;

  return (
    <div className="flex flex-col gap-6">
      {showChoicePrompt && profile.directory_listed === null && (
        <div className="p-3 text-sm text-blue-900 border border-blue-200 rounded-lg bg-blue-50">
          Choose whether to be listed in the team-formation directory and what your card shows.
          You can change this at any time.
        </div>
      )}

      <ListingChoice
        listed={listed}
        onChange={(next) => {
          setListed(next);
          // Listing always shows role; keep it ticked so un-listing later
          // doesn't silently untick it. The attendee can untick it then.
          if (next) setVisible((current) => withRoleIfListed([...current], true));
        }}
      />

      <section className="flex flex-col gap-2">
        <h3 className="font-semibold">What your card shows</h3>
        <p className="text-sm text-gray-600">
          Checked fields are shown to anyone who adds you as a contact, whether they found you in
          the directory or scanned your badge. We pulled these values from your RSVP, but
          edits here only apply to this card.
        </p>

        <div className="flex flex-col border border-gray-200 divide-y rounded-lg">
          <div className="flex items-center gap-3 p-3 text-sm">
            <div className="w-[13.5rem] shrink-0 font-medium">
              <CheckboxInput
                name="always-visible-name"
                value="name"
                label="Name"
                checked
                disabled
                onChange={() => undefined}
                wrapperClassName=""
              />
            </div>
            <span className="flex-1 text-gray-600">{fullCard ? fullName(fullCard) : ''}</span>
            <span className="text-xs text-gray-500">Always visible</span>
          </div>
          <div className="flex items-center gap-3 p-3 text-sm">
            <div className="w-[13.5rem] shrink-0 font-medium">
              <CheckboxInput
                name="always-visible-class"
                value="participation_class"
                label="Participation class"
                checked
                disabled
                onChange={() => undefined}
                wrapperClassName=""
              />
            </div>
            <span className="flex-1 text-gray-600">
              {fullCard ? PARTICIPATION_CLASS_LABELS[fullCard.participation_class] : ''}
            </span>
            <span className="text-xs text-gray-500">Always visible</span>
          </div>

          {SHAREABLE_FIELDS.filter(
            // Roles only apply to participants, so don't offer the toggle to others.
            ({ field }) =>
              field !== ShareableProfileFieldEnum.role ||
              fullCard?.participation_class === ParticipationClassEnum.P,
          ).map(({ field, label, inputType }) => {
            const lockedByListing = field === ShareableProfileFieldEnum.role && listed === true;
            const checked = lockedByListing || visible.has(field);
            return (
              <div key={field} className="flex flex-col gap-2 p-3 text-sm sm:flex-row sm:items-start">
                <div className="sm:w-[13.5rem] shrink-0 font-medium">
                  <CheckboxInput
                    name="visible_fields"
                    value={field}
                    label={label}
                    checked={checked}
                    disabled={lockedByListing}
                    onChange={() => toggle(field)}
                    wrapperClassName=""
                  />
                </div>
                <div className="flex-1 min-w-0">
                  {field === ShareableProfileFieldEnum.photo &&
                    (fullCard?.photo_url ? (
                      <img
                        src={fullCard.photo_url}
                        alt=""
                        className="object-cover w-10 h-10 rounded-full"
                      />
                    ) : (
                      <span className="text-gray-500">
                        No photo yet.{' '}
                        <Link href="/settings" className="text-themePrimary hover:text-themePrimaryHover hover:underline">
                          Upload one in Settings
                        </Link>
                        .
                      </span>
                    ))}
                  {field === ShareableProfileFieldEnum.role && (
                    <span className="text-gray-600">
                      {fullCard?.participation_role
                        ? PARTICIPATION_ROLE_LABELS[fullCard.participation_role]
                        : 'Not set'}
                      <span className="block text-xs text-gray-500">
                        {lockedByListing
                          ? 'Always shown while you\u2019re listed.'
                          : 'Optional while you\u2019re not listed.'}
                      </span>
                    </span>
                  )}
                  {isOverridable(field) &&
                    (() => {
                      const source = sourceValues?.[field] ?? '';
                      const edited = overrides[field] !== undefined;
                      const common = {
                        name: field,
                        value: values[field],
                        placeholder: `Add your ${label.toLowerCase()}`,
                        ariaLabel: `${label} for your card`,
                        wrapperClassName: 'relative w-full',
                        onChange: (
                          e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
                        ) => setValues((current) => ({ ...current, [field]: e.target.value })),
                      };
                      return (
                        <>
                          {inputType === 'textarea' ? (
                            <TextAreaInput rows={3} maxLength={1000} {...common} />
                          ) : (
                            <TextInput type={inputType} {...common} />
                          )}
                          {edited && (
                            <span className="flex flex-wrap gap-x-2 mt-1 text-xs text-gray-500">
                              <span>
                                {source
                                  ? 'Changed for this event only; your RSVP isn\u2019t affected.'
                                  : 'Added for this event only.'}
                              </span>
                              {source && (
                                <button
                                  type="button"
                                  className="text-themePrimary hover:text-themePrimaryHover hover:underline"
                                  onClick={() =>
                                    setValues((current) => ({ ...current, [field]: source }))
                                  }
                                >
                                  Use RSVP value
                                </button>
                              )}
                            </span>
                          )}
                        </>
                      );
                    })()}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {preview && (
        <section className="flex flex-col gap-2">
          <h3 className="font-semibold">Preview</h3>
          <p className="text-sm text-gray-600">
            {listed
              ? 'This is how you appear in the directory and to anyone who adds you.'
              : 'This is what someone sees after scanning your badge.'}
          </p>
          <ProfileCardView card={preview} />
        </section>
      )}

      <div className="flex gap-3">
        <AppButton
          size="small"
          onClick={save}
          disabled={isSaving || listed === null || !isDirty}
        >
          {isSaving ? 'Saving…' : 'Save card'}
        </AppButton>
        {listed === null && (
          <span className="self-center text-sm text-gray-500">
            Choose a directory listing option to save.
          </span>
        )}
        {isDirty && (
          <AppButton size="small" variant="secondary" onClick={() => resetFrom(profile)}>
            Discard changes
          </AppButton>
        )}
      </div>
    </div>
  );
}
