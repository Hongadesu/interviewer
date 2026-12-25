import { isHttpUrl } from './applications'
import { EVENT_TYPE_LABELS, getEventTitle } from './event-labels'
import type { EventSchedule, EventSummary } from './events'

export interface IcsEvent extends EventSummary {
  /** ISO 8601, UTC. */
  createdAt: string
  /** Job posting link; empty when unknown. */
  applicationUrl: string
}

const MAX_LINE_BYTES = 75
const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

const TIMED_REMINDERS = ['-P1D', '-PT30M']
/** Relative to local midnight, so the reminder shows at 09:00 on the day. */
const ALL_DAY_REMINDERS = ['PT9H']

/** Builds an iCalendar (RFC 5545) document. */
export function buildIcs(events: readonly IcsEvent[], exportedAt: Date): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Interviewer//Interviewer//ZH-TW',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events.flatMap((event) => buildEvent(event, exportedAt)),
    'END:VCALENDAR'
  ]
  return lines.map((line) => `${foldLine(line)}\r\n`).join('')
}

function buildEvent(event: IcsEvent, exportedAt: Date): string[] {
  const { schedule, location } = event
  const summary = escapeText(`${event.company} · ${getEventTitle(event)}`)
  const reminders = schedule.isAllDay ? ALL_DAY_REMINDERS : TIMED_REMINDERS

  return [
    'BEGIN:VEVENT',
    `UID:${getUid(event)}`,
    `DTSTAMP:${formatTimestamp(exportedAt)}`,
    // Later exports must outrank earlier ones for calendars to apply the changes.
    `SEQUENCE:${Math.floor(exportedAt.getTime() / MINUTE)}`,
    ...buildSchedule(schedule),
    `SUMMARY:${summary}`,
    ...(location ? [`LOCATION:${escapeText(location)}`] : []),
    `DESCRIPTION:${escapeText(describe(event))}`,
    ...reminders.flatMap((trigger) => [
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${summary}`,
      `TRIGGER:${trigger}`,
      'END:VALARM'
    ]),
    'END:VEVENT'
  ]
}

/** The creation time keeps ids unique when a restored backup reuses them. */
function getUid({ id, createdAt }: IcsEvent): string {
  return `event-${id}-${new Date(createdAt).getTime()}@interviewer`
}

function buildSchedule({ isAllDay, startsAt, endsAt }: EventSchedule): string[] {
  if (isAllDay) {
    const nextDay = new Date(new Date(startsAt).getTime() + DAY).toISOString().slice(0, 10)
    return [
      `DTSTART;VALUE=DATE:${startsAt.replaceAll('-', '')}`,
      `DTEND;VALUE=DATE:${nextDay.replaceAll('-', '')}`
    ]
  }
  return [
    `DTSTART:${formatTimestamp(new Date(startsAt))}`,
    ...(endsAt ? [`DTEND:${formatTimestamp(new Date(endsAt))}`] : [])
  ]
}

function describe({ type, applicationTitle, location, applicationUrl }: IcsEvent): string {
  return [
    `職稱：${applicationTitle}`,
    `類型：${EVENT_TYPE_LABELS[type]}`,
    location && isHttpUrl(location) && `會議連結：${location}`,
    applicationUrl && `職缺連結：${applicationUrl}`
  ]
    .filter(Boolean)
    .join('\n')
}

/** For example `20261224T060000Z`. */
function formatTimestamp(date: Date): string {
  return date.toISOString().replace(/[-:]|\.\d{3}/g, '')
}

function escapeText(value: string): string {
  return (
    value
      .replace(/\r\n?/g, '\n')
      // eslint-disable-next-line no-control-regex -- iCalendar text forbids control characters.
      .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
      .replace(/[\\;,]/g, '\\$&')
      .replaceAll('\n', '\\n')
  )
}

/** The limit counts UTF-8 bytes, and a line break must not split a character. */
function foldLine(line: string): string {
  const encoder = new TextEncoder()
  let folded = ''
  let bytes = 0
  for (const character of line) {
    const size = encoder.encode(character).length
    if (bytes + size > MAX_LINE_BYTES) {
      folded += '\r\n '
      bytes = 1
    }
    folded += character
    bytes += size
  }
  return folded
}
