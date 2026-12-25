import { getStartTime, type EventSchedule } from '@shared/events'
import { toLocalDate } from '@shared/local-date'

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

export function formatTime(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** For example `週四`. */
export function formatWeekday(date: Date): string {
  return `週${WEEKDAYS[date.getDay()]}`
}

/** For example `12/24`. */
export function formatMonthDay(date: Date): string {
  return `${date.getMonth() + 1}/${date.getDate()}`
}

/** For example `12/24（週四）`. */
export function formatShortDate(date: Date): string {
  return `${formatMonthDay(date)}（${formatWeekday(date)}）`
}

/** For example `2026年12月24日（週四）`. */
export function formatDate(date: Date): string {
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日（${formatWeekday(date)}）`
}

/** For example `2026年12月24日（週四）14:00–15:00`. */
export function formatSchedule(schedule: EventSchedule): string {
  return `${formatDate(new Date(getStartTime(schedule)))}${formatTimeRange(schedule)}`
}

/** For example `14:00–15:00` or `全天`. */
export function formatTimeRange(schedule: EventSchedule): string {
  const start = new Date(getStartTime(schedule))
  if (schedule.isAllDay) return '全天'
  if (schedule.endsAt === null) return formatTime(start)

  const end = new Date(schedule.endsAt)
  const days = countDays(start, end)
  let endPrefix = ''
  if (days === 1) endPrefix = '隔天 '
  else if (days > 1) endPrefix = formatDate(end)
  return `${formatTime(start)}–${endPrefix}${formatTime(end)}`
}

/** Counts calendar days, regardless of the time of day. */
export function countDays(from: Date, to: Date): number {
  const toDay = (date: Date): number =>
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  return toDay(to) - toDay(from)
}

/** A short form relative to today, for example `明天 14:00` or `1/5（週二）`. */
export function formatRelativeStart(schedule: EventSchedule, now: Date): string {
  const start = new Date(getStartTime(schedule))
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  const startDate = toLocalDate(start)

  let day = formatShortDate(start)
  if (startDate === toLocalDate(now)) day = '今天'
  else if (startDate === toLocalDate(tomorrow)) day = '明天'
  return schedule.isAllDay ? day : `${day} ${formatTime(start)}`
}
