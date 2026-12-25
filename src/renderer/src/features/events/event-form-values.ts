import type { Stage } from '@shared/applications'
import {
  hasDuration,
  type CreateEventInput,
  type EventDetail,
  type EventSchedule,
  type EventType,
  type InterviewFields,
  type InterviewFormat,
  type UpdateEventInput
} from '@shared/events'
import { toLocalDate } from '@shared/local-date'
import { countDays, formatTime } from './event-time'

const DEFAULT_START_HOUR = 10
const DEFAULT_DURATION_MINUTES = 60
const MINUTES_PER_DAY = 24 * 60

export type OpenStage = Exclude<Stage, 'closed'>

export interface NewApplicationValues {
  company: string
  title: string
  /** `null` follows the default for the event type. */
  stage: OpenStage | null
}

export interface EventFormValues {
  type: EventType
  applicationId: number | null
  /** Takes precedence over `applicationId`. */
  newApplication: NewApplicationValues | null
  title: string
  isAllDay: boolean
  /** `YYYY-MM-DD` */
  date: string
  /** `HH:mm` */
  startTime: string
  /** `HH:mm`; an earlier time than the start falls on the next day. */
  endTime: string
  /** Whole days added to the end, only for events stretched over several days in the calendar. */
  extraDays: number
  /** `null` follows the next round of the application. */
  round: string | null
  format: InterviewFormat | null
  location: string
  interviewers: string
  preparationNotes: string
  review: string
}

export interface EventFormDefaults {
  startsAt: Date
  type?: EventType
  applicationId?: number
  /** Deadlines and follow-ups only; defaults to `true`. */
  isAllDay?: boolean
}

export type EventFormErrors = Partial<
  Record<
    'application' | 'company' | 'jobTitle' | 'date' | 'startTime' | 'endTime' | 'round',
    string
  >
>

/** Suggests the next morning when no time was chosen. */
export function suggestStart(now: Date): Date {
  return suggestStartOn(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))
}

export function suggestStartOn(day: Date): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), DEFAULT_START_HOUR)
}

export function createFormValues({
  startsAt,
  type = 'interview',
  applicationId,
  isAllDay = true
}: EventFormDefaults): EventFormValues {
  return {
    type,
    applicationId: applicationId ?? null,
    newApplication: null,
    title: '',
    isAllDay,
    date: toLocalDate(startsAt),
    startTime: formatTime(startsAt),
    endTime: addMinutes(formatTime(startsAt), DEFAULT_DURATION_MINUTES),
    extraDays: 0,
    round: null,
    format: null,
    location: '',
    interviewers: '',
    preparationNotes: '',
    review: ''
  }
}

export function toFormValues(event: EventDetail): EventFormValues {
  const { type, applicationId, title, schedule, interview } = event
  // An all-day event has no time, so the form suggests one in case the user adds it.
  const startsAt = new Date(schedule.isAllDay ? `${schedule.startsAt}T10:00:00` : schedule.startsAt)
  const values = createFormValues({ startsAt, type, applicationId })
  const { round, ...interviewText } = interview ?? { round: null }

  const endsAt = schedule.endsAt ? new Date(schedule.endsAt) : null
  const endTime = endsAt ? formatTime(endsAt) : values.endTime
  const endDayOffset = endsAt ? countDays(startsAt, endsAt) : 0

  return {
    ...values,
    ...interviewText,
    title,
    isAllDay: schedule.isAllDay,
    endTime,
    extraDays: Math.max(0, endDayOffset - (endTime < values.startTime ? 1 : 0)),
    round: round === null ? null : String(round)
  }
}

export function getDefaultStage(type: EventType): OpenStage {
  return type === 'interview' ? 'interviewing' : 'saved'
}

/** Moves the end together with the start to keep the duration. */
export function changeStartTime(
  { startTime, endTime }: Pick<EventFormValues, 'startTime' | 'endTime'>,
  next: string
): Pick<EventFormValues, 'startTime' | 'endTime'> {
  if (!startTime || !endTime || !next) return { startTime: next, endTime }
  return { startTime: next, endTime: addMinutes(endTime, toMinutes(next) - toMinutes(startTime)) }
}

/** Returns how many days after the start date the event ends. */
export function getEndDayOffset({ startTime, endTime, extraDays }: EventFormValues): number {
  return extraDays + (startTime && endTime && endTime < startTime ? 1 : 0)
}

/** Returns `null` while the date or time is incomplete or invalid. */
export function getSchedule(values: EventFormValues): EventSchedule | null {
  const { type, isAllDay, date, startTime, endTime, extraDays } = values
  if (!date) return null
  if (!hasDuration(type) && isAllDay) {
    return { isAllDay: true, startsAt: date, endsAt: null, timeZone: null }
  }
  if (!startTime) return null

  const base = {
    isAllDay: false,
    startsAt: toTimestamp(date, startTime),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
  } as const
  if (!hasDuration(type)) return { ...base, endsAt: null }
  if (!endTime || (endTime === startTime && extraDays === 0)) return null
  return { ...base, endsAt: toTimestamp(date, endTime, getEndDayOffset(values)) }
}

export function validateEvent(values: EventFormValues): EventFormErrors {
  const { type, applicationId, newApplication, isAllDay, date, round } = values
  const { startTime, endTime, extraDays } = values
  const needsEnd = hasDuration(type)
  const needsStart = needsEnd || !isAllDay

  return {
    ...(!newApplication && applicationId === null && { application: '請選擇應徵' }),
    ...(newApplication && !newApplication.company.trim() && { company: '請輸入公司' }),
    ...(newApplication && !newApplication.title.trim() && { jobTitle: '請輸入職稱' }),
    ...(!date && { date: '請選擇日期' }),
    ...(needsStart && !startTime && { startTime: '請輸入時間' }),
    ...(needsEnd && !endTime && { endTime: '請輸入時間' }),
    ...(needsEnd &&
      endTime &&
      endTime === startTime &&
      extraDays === 0 && { endTime: '結束時間不可與開始相同' }),
    ...(type === 'interview' &&
      round !== null &&
      !/^[1-9]\d{0,2}$/.test(round) && { round: '請輸入大於 0 的整數' })
  }
}

/** Expects values that passed `validateEvent`. */
export function toCreateInput(values: EventFormValues): CreateEventInput {
  const { type, applicationId, newApplication, title } = values
  const fields = {
    type,
    title: title.trim(),
    schedule: getSchedule(values)!,
    ...(type === 'interview' && { interview: toInterviewFields(values) })
  }

  if (!newApplication) return { ...fields, applicationId: applicationId! }
  return {
    ...fields,
    newApplication: {
      company: newApplication.company.trim(),
      title: newApplication.title.trim(),
      stage: newApplication.stage ?? getDefaultStage(type)
    }
  }
}

/** Expects values that passed `validateEvent`. */
export function toUpdateInput(values: EventFormValues, event: EventDetail): UpdateEventInput {
  const schedule = getSchedule(values)!
  const { isAllDay, startsAt, endsAt } = event.schedule
  // Finished events reject any schedule, and an unchanged one should keep its time zone.
  const isRescheduled =
    schedule.isAllDay !== isAllDay || schedule.startsAt !== startsAt || schedule.endsAt !== endsAt

  return {
    title: values.title.trim(),
    ...(isRescheduled && { schedule }),
    ...(event.type === 'interview' && {
      interview: { ...toInterviewFields(values), review: values.review }
    })
  }
}

function toInterviewFields(values: EventFormValues): Partial<InterviewFields> {
  const { round, format, location, interviewers, preparationNotes } = values
  return {
    ...(round !== null && { round: Number(round) }),
    format,
    location: location.trim(),
    interviewers: interviewers.trim(),
    preparationNotes
  }
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function addMinutes(time: string, minutes: number): string {
  const total = (toMinutes(time) + minutes + MINUTES_PER_DAY) % MINUTES_PER_DAY
  return formatTime(new Date(2000, 0, 1, 0, total))
}

function toTimestamp(date: string, time: string, dayOffset = 0): string {
  const result = new Date(`${date}T${time}:00`)
  result.setDate(result.getDate() + dayOffset)
  return result.toISOString()
}
