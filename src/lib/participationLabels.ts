import { ParticipationClassEnum, RecommendedForEnum } from '@/types/models';

/**
 * Display names for participation classes. Typed against the generated enum so
 * a class added on the backend shows up here as a type error.
 */
export const PARTICIPATION_CLASS_LABELS: Record<ParticipationClassEnum, string> = {
  P: 'Hacker',
  M: 'Mentor',
  J: 'Judge',
  S: 'Sponsor',
  V: 'Volunteer',
  O: 'Organizer',
  G: 'Guardian',
  E: 'Media',
};

/** The label for a participation class code, or '' when it's missing or unknown. */
export function participationClassLabel(code: string | null | undefined): string {
  return (code && PARTICIPATION_CLASS_LABELS[code as ParticipationClassEnum]) || '';
}

/**
 * Short display names for participation roles. The application form uses its
 * own longer wording (participation_role_display_name).
 */
export const PARTICIPATION_ROLE_LABELS: Record<RecommendedForEnum, string> = {
  A: 'Designer',
  D: 'Developer',
  S: 'Specialist',
  P: 'Project Manager',
};
