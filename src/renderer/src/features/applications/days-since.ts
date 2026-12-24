const DAY_IN_MS = 24 * 60 * 60 * 1000

/** Counts local calendar days, not elapsed 24-hour periods. */
export function daysSince(timestamp: string, now: Date): number {
  return Math.max(0, Math.round((startOfDay(now) - startOfDay(new Date(timestamp))) / DAY_IN_MS))
}

// Using UTC for the difference avoids 23- and 25-hour days around DST changes.
function startOfDay(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
}
