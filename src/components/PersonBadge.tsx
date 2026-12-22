import type { HouseholdMember } from '../core/types';

interface PersonBadgeProps {
  member: HouseholdMember | null | undefined;
  /** Name neben dem Kürzel anzeigen */
  withName?: boolean;
}

/** Kürzel einer Person in ihrer Farbe; ohne Person ein „?“ für „Offen“ */
export function PersonBadge({ member, withName = false }: PersonBadgeProps) {
  return (
    <span className="person-badge">
      <span className={`person-badge-dot mono tone-${member?.tone ?? 'person-open'}`} aria-hidden="true">
        {member?.initials ?? '?'}
      </span>
      <span className={withName ? undefined : 'sr-only'}>{member?.name ?? 'Offen'}</span>
    </span>
  );
}
