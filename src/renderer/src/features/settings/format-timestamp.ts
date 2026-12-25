import { formatDate, formatTime } from '@/features/events/event-time'

/** For example `2026年12月24日（週四）14:00`. */
export function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp)
  return `${formatDate(date)}${formatTime(date)}`
}
