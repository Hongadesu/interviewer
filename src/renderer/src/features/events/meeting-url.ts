import { isHttpUrl } from '@shared/applications'
import type { EventSummary } from '@shared/events'

/** Ignores the links of on-site and phone interviews, which may point to a map. */
export function getMeetingUrl({
  format,
  location
}: Pick<EventSummary, 'format' | 'location'>): string | null {
  const canBeOnline = format === 'video' || format === null
  return canBeOnline && location && isHttpUrl(location) ? location : null
}
