import { describe, expect, it } from 'vitest';
import { ProfileCard, ShareableProfileFieldEnum as F } from '@/types/models';
import { initialFieldValues, maskCard, overridesFromFieldValues } from './profileFields';

const fullCard: ProfileCard = {
  attendee_id: '00000000-0000-0000-0000-000000000001',
  first_name: 'Ada',
  last_name: 'Lovelace',
  participation_class: 'P',
  directory_listed: false,
  participation_role: 'D',
  looking_for_team: true,
  team_name: null,
  photo_url: 'https://example.com/ada.png',
  bio: 'saved override bio',
  email: 'ada@example.com',
  discord: 'ada#1',
  portfolio: 'https://ada.dev',
  secondary_portfolio: null,
};

const sourceValues = {
  bio: 'RSVP bio',
  email: 'ada@example.com',
  discord: 'ada#1',
  portfolio: 'https://ada.dev',
  secondary_portfolio: null,
};

describe('maskCard', () => {
  it('shows only name and class when unlisted with nothing visible', () => {
    const card = maskCard(fullCard, false, new Set(), {}, sourceValues);
    expect(card.first_name).toBe('Ada');
    expect(card.participation_class).toBe('P');
    for (const key of [
      'participation_role', 'looking_for_team', 'team_name', 'photo_url',
      'bio', 'email', 'discord', 'portfolio', 'secondary_portfolio',
    ] as const) {
      expect(card[key], key).toBeNull();
    }
  });

  it('always shows role and team status when listed', () => {
    const card = maskCard(fullCard, true, new Set(), {}, sourceValues);
    expect(card.participation_role).toBe('D');
    expect(card.looking_for_team).toBe(true);
    expect(card.email).toBeNull();
  });

  it('shows role for unlisted people only if they made it visible', () => {
    expect(maskCard(fullCard, false, new Set([F.role]), {}, sourceValues).participation_role).toBe('D');
  });

  it('never shows team status or role for non-participants', () => {
    const mentor = { ...fullCard, participation_class: 'M' as const };
    const card = maskCard(mentor, true, new Set([F.role]), {}, sourceValues);
    expect(card.looking_for_team).toBeNull();
    expect(card.participation_role).toBeNull();
  });

  it('uses overrides, treats "" as cleared, and otherwise shows the source value', () => {
    const visible = new Set([F.bio]);
    expect(maskCard(fullCard, false, visible, { bio: 'New bio' }, sourceValues).bio).toBe('New bio');
    expect(maskCard(fullCard, false, visible, { bio: '  ' }, sourceValues).bio).toBeNull();
    // full_card holds the saved override; with no override the RSVP value shows.
    expect(maskCard(fullCard, false, visible, {}, sourceValues).bio).toBe('RSVP bio');
  });
});

describe('editable field values', () => {
  it('pre-fill from overrides, then the RSVP value', () => {
    const values = initialFieldValues({ bio: 'Mine', email: '' }, sourceValues);
    expect(values.bio).toBe('Mine');
    expect(values.email).toBe('');
    expect(values.discord).toBe('ada#1');
    expect(values.secondary_portfolio).toBe('');
  });

  it('only store what differs from the RSVP value', () => {
    const values = initialFieldValues({}, sourceValues);
    expect(overridesFromFieldValues(values, sourceValues)).toEqual({});
    expect(
      overridesFromFieldValues({ ...values, bio: 'Edited ', email: '', discord: 'ada#1 ' }, sourceValues),
    ).toEqual({ bio: 'Edited', email: '' });
  });
});
