import type { ApplicationSummary } from '@shared/applications'

export const GUIDE_IDS = ['record', 'progress', 'schedule'] as const
export type GuideId = (typeof GUIDE_IDS)[number]

export function canStart(id: GuideId, applications: readonly ApplicationSummary[]): boolean {
  return id === 'record' || applications.some(isActive)
}

/** Picks the application that the user most likely remembers. */
export function findRecentApplication(
  applications: readonly ApplicationSummary[]
): ApplicationSummary | undefined {
  return applications
    .filter(isActive)
    .reduce<ApplicationSummary | undefined>(
      (latest, item) => (latest && latest.lastActivityAt >= item.lastActivityAt ? latest : item),
      undefined
    )
}

export function isActive({ stage }: Pick<ApplicationSummary, 'stage'>): boolean {
  return stage !== 'closed'
}
