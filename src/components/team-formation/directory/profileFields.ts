import {
  ParticipationClassEnum,
  ProfileCard,
  ProfileSourceValues,
  ShareableProfileFieldEnum,
} from '@/types/models';

/** Fields an attendee can replace for this event. Mirrors team_directory.OVERRIDABLE_FIELDS. */
export const OVERRIDABLE_FIELDS = [
  ShareableProfileFieldEnum.bio,
  ShareableProfileFieldEnum.email,
  ShareableProfileFieldEnum.discord,
  ShareableProfileFieldEnum.portfolio,
  ShareableProfileFieldEnum.secondary_portfolio,
] as const;

export type OverridableField = (typeof OVERRIDABLE_FIELDS)[number];

export const isOverridable = (field: ShareableProfileFieldEnum): field is OverridableField =>
  (OVERRIDABLE_FIELDS as readonly string[]).includes(field);

export const SHAREABLE_FIELDS: {
  field: ShareableProfileFieldEnum;
  label: string;
  inputType?: 'text' | 'email' | 'url' | 'textarea';
}[] = [
  { field: ShareableProfileFieldEnum.photo, label: 'Photo' },
  { field: ShareableProfileFieldEnum.role, label: 'Role' },
  { field: ShareableProfileFieldEnum.bio, label: 'Bio', inputType: 'textarea' },
  { field: ShareableProfileFieldEnum.email, label: 'Email', inputType: 'email' },
  { field: ShareableProfileFieldEnum.discord, label: 'Discord', inputType: 'text' },
  { field: ShareableProfileFieldEnum.portfolio, label: 'Portfolio', inputType: 'url' },
  {
    field: ShareableProfileFieldEnum.secondary_portfolio,
    label: 'Secondary portfolio',
    inputType: 'url',
  },
];

export const fullName = (card: Pick<ProfileCard, 'first_name' | 'last_name'>) =>
  `${card.first_name ?? ''} ${card.last_name ?? ''}`.trim();

/**
 * What others would see, given a card with every field filled in and the
 * attendee's (unsaved) choices. Mirrors team_directory.build_card.
 */
export function maskCard(
  fullCard: ProfileCard,
  listed: boolean,
  visible: ReadonlySet<ShareableProfileFieldEnum>,
  overrides: Partial<Record<OverridableField, string>>,
  sourceValues: ProfileSourceValues | undefined,
): ProfileCard {
  const isParticipant = fullCard.participation_class === ParticipationClassEnum.P;
  const value = (field: OverridableField) => {
    if (!visible.has(field)) return null;
    const override = overrides[field];
    // An override of "" means the attendee cleared the field on purpose.
    if (override !== undefined) return override.trim() || null;
    // fullCard holds the *saved* overrides, so use the source value here.
    return sourceValues?.[field] ?? null;
  };
  return {
    ...fullCard,
    directory_listed: listed,
    // Roles only describe hackers; never shown for mentors, judges, etc.
    participation_role:
      isParticipant && (listed || visible.has(ShareableProfileFieldEnum.role))
        ? fullCard.participation_role
        : null,
    looking_for_team: listed && isParticipant ? fullCard.looking_for_team : null,
    team_name: listed && isParticipant ? fullCard.team_name : null,
    photo_url: visible.has(ShareableProfileFieldEnum.photo) ? fullCard.photo_url : null,
    bio: value(ShareableProfileFieldEnum.bio),
    email: value(ShareableProfileFieldEnum.email),
    discord: value(ShareableProfileFieldEnum.discord),
    portfolio: value(ShareableProfileFieldEnum.portfolio),
    secondary_portfolio: value(ShareableProfileFieldEnum.secondary_portfolio),
  };
}

export type FieldValues = Record<OverridableField, string>;

/** What each field's input starts with: the saved override, else the RSVP/profile value. */
export function initialFieldValues(
  overrides: Partial<Record<OverridableField, string | null>>,
  sourceValues: ProfileSourceValues | undefined,
): FieldValues {
  return Object.fromEntries(
    OVERRIDABLE_FIELDS.map((field) => [field, overrides[field] ?? sourceValues?.[field] ?? '']),
  ) as FieldValues;
}

/**
 * The overrides to store for what the attendee typed: only fields that differ
 * from the RSVP/profile value, so later RSVP edits still show through.
 * An emptied field is kept as "" (a deliberate "show nothing").
 */
export function overridesFromFieldValues(
  values: FieldValues,
  sourceValues: ProfileSourceValues | undefined,
): Partial<Record<OverridableField, string>> {
  const overrides: Partial<Record<OverridableField, string>> = {};
  for (const field of OVERRIDABLE_FIELDS) {
    const typed = values[field].trim();
    if (typed !== (sourceValues?.[field] ?? '').trim()) overrides[field] = typed;
  }
  return overrides;
}

export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
