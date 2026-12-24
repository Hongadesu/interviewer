/** Formats the local calendar date as `YYYY-MM-DD`. */
export function toLocalDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** Returns local midnight of a `YYYY-MM-DD` date. */
export function parseLocalDate(value: string): Date {
  // Without an offset, the date-time form is parsed as local time.
  return new Date(`${value}T00:00:00`)
}

export function isLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}
