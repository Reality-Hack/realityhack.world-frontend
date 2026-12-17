import { ReactNode } from 'react';
import { ProfileCard } from '@/types/models';
import { PARTICIPATION_CLASS_LABELS, PARTICIPATION_ROLE_LABELS } from '@/lib/participationLabels';
import { fullName } from './profileFields';

function Initials({ card }: { card: ProfileCard }) {
  const initials = `${card.first_name?.charAt(0) ?? ''}${card.last_name?.charAt(0) ?? ''}`.toUpperCase();
  return (
    <div className="flex items-center justify-center w-12 h-12 text-gray-600 bg-gray-200 rounded-full shrink-0">
      {initials}
    </div>
  );
}

function ExternalLink({ href }: { href: string }) {
  const label = href.replace(/^https?:\/\//, '').replace(/\/$/, '');
  // Values are user-supplied; never render anything but http(s) as a link.
  if (!/^https?:\/\//i.test(href)) return <span className="break-all">{href}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-themePrimary break-all hover:text-themePrimaryHover hover:underline"
    >
      {label}
    </a>
  );
}

/** A person's team-formation card. Fields the person hid arrive as null and are skipped. */
export default function ProfileCardView({
  card,
  actions,
  children,
}: {
  card: ProfileCard;
  /** Buttons shown at the top right, e.g. Connect / Forget. */
  actions?: ReactNode;
  /** Extra content under the card body, e.g. a private note. */
  children?: ReactNode;
}) {
  const roleLabel = card.participation_role
    ? PARTICIPATION_ROLE_LABELS[card.participation_role]
    : null;

  return (
    <div className="flex flex-col min-w-0 gap-3 p-4 bg-white border border-gray-200 rounded-lg shadow-sm">
      <div className="flex items-start gap-3">
        {card.photo_url ? (
          <img
            src={card.photo_url}
            alt=""
            className="object-cover object-center w-12 h-12 rounded-full shrink-0"
          />
        ) : (
          <Initials card={card} />
        )}
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold leading-tight [overflow-wrap:anywhere]">
            {fullName(card)}
          </h3>
          <p className="text-sm text-gray-600">
            {PARTICIPATION_CLASS_LABELS[card.participation_class]}
            {roleLabel && <span className="text-themeText"> · {roleLabel}</span>}
          </p>
          {card.looking_for_team === true && (
            <span className="inline-block px-2 py-0.5 mt-1 text-xs font-medium text-green-700 bg-green-50 rounded">
              Looking for a team
            </span>
          )}
          {card.looking_for_team === false && card.team_name && (
            <span className="inline-block px-2 py-0.5 mt-1 text-xs font-medium text-orange-700 bg-orange-50 rounded">
              Team: {card.team_name}
            </span>
          )}
        </div>
        {actions && <div className="flex flex-wrap justify-end gap-2 shrink-0">{actions}</div>}
      </div>

      {card.bio && (
        <p className="text-sm text-gray-700 whitespace-pre-line [overflow-wrap:anywhere]">
          {card.bio}
        </p>
      )}

      {(card.email || card.discord || card.portfolio || card.secondary_portfolio) && (
        <dl className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-1 text-sm">
          {card.email && (
            <>
              <dt className="text-gray-500">Email</dt>
              <dd>
                <a href={`mailto:${card.email}`} className="text-themePrimary break-all hover:text-themePrimaryHover hover:underline">
                  {card.email}
                </a>
              </dd>
            </>
          )}
          {card.discord && (
            <>
              <dt className="text-gray-500">Discord</dt>
              <dd className="break-all">{card.discord}</dd>
            </>
          )}
          {card.portfolio && (
            <>
              <dt className="text-gray-500">Portfolio</dt>
              <dd>
                <ExternalLink href={card.portfolio} />
              </dd>
            </>
          )}
          {card.secondary_portfolio && (
            <>
              <dt className="text-gray-500">Portfolio</dt>
              <dd>
                <ExternalLink href={card.secondary_portfolio} />
              </dd>
            </>
          )}
        </dl>
      )}

      {children}
    </div>
  );
}
