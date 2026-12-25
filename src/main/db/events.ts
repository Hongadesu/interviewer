import {
  getNextRound,
  hasDuration,
  type CreateEventInput,
  type EventDetail,
  type EventSchedule,
  type EventSummary,
  type EventType,
  type InterviewFields,
  type InterviewResult,
  type RecordResultInput,
  type UpdateEventInput
} from '@shared/events'
import type { IcsEvent } from '@shared/ics'
import { isLocalDate } from '@shared/local-date'

import { AppError } from '../app-error'
import type { Db } from '.'
import type { ApplicationsRepository } from './applications'
import { createEventReader } from './event-reader'

const EMPTY_INTERVIEW: Omit<InterviewFields, 'round'> = {
  format: null,
  location: '',
  interviewers: '',
  preparationNotes: '',
  review: ''
}

interface ScheduleParams {
  isAllDay: 0 | 1
  startsAt: string
  endsAt: string | null
  timeZone: string | null
}

export interface EventsRepository {
  list: () => EventSummary[]
  /** Skips ids that do not exist. */
  listForExport: (ids: number[]) => IcsEvent[]
  create: (input: CreateEventInput) => EventDetail
  update: (id: number, input: UpdateEventInput) => EventDetail
  /** Completes an interview, or replaces the result of a completed one. */
  recordResult: (id: number, input: RecordResultInput) => EventDetail
  /** Completes any event other than an interview. */
  complete: (id: number) => EventDetail
  cancel: (id: number) => EventDetail
  /** Reverts a completion or cancellation, discarding the interview result. */
  reopen: (id: number) => EventDetail
  remove: (id: number) => void
}

export function createEventsRepository(
  db: Db,
  applications: Pick<ApplicationsRepository, 'create'>,
  now: () => Date = () => new Date()
): EventsRepository {
  const reader = createEventReader(db)

  const insertEvent = db
    .prepare<
      ScheduleParams & {
        applicationId: number
        type: EventType
        title: string
        createdAt: string
      },
      number
    >(
      `INSERT INTO events
         (application_id, type, title, is_all_day, starts_at, ends_at, time_zone,
          created_at, updated_at)
       VALUES (@applicationId, @type, @title, @isAllDay, @startsAt, @endsAt, @timeZone,
          @createdAt, @createdAt)
       RETURNING id`
    )
    .pluck()
  const updateEvent = db.prepare<ScheduleParams & { id: number; title: string; updatedAt: string }>(
    `UPDATE events SET
       title = @title, is_all_day = @isAllDay, starts_at = @startsAt, ends_at = @endsAt,
       time_zone = @timeZone, updated_at = @updatedAt
     WHERE id = @id`
  )
  const updateState = db.prepare<{
    id: number
    completedAt: string | null
    cancelledAt: string | null
    updatedAt: string
  }>(
    `UPDATE events SET
       completed_at = @completedAt, cancelled_at = @cancelledAt, updated_at = @updatedAt
     WHERE id = @id`
  )
  const saveInterview = db.prepare<InterviewFields & { eventId: number }>(
    `INSERT INTO interviews
       (event_id, round, format, location, interviewers, preparation_notes, review)
     VALUES (@eventId, @round, @format, @location, @interviewers, @preparationNotes, @review)
     ON CONFLICT (event_id) DO UPDATE SET
       round = excluded.round, format = excluded.format, location = excluded.location,
       interviewers = excluded.interviewers, preparation_notes = excluded.preparation_notes,
       review = excluded.review`
  )
  const updateResult = db.prepare<[InterviewResult | null, number]>(
    'UPDATE interviews SET result = ? WHERE event_id = ?'
  )
  const updateActivity = db.prepare<[string, number]>(
    'UPDATE applications SET last_activity_at = ? WHERE id = ?'
  )
  const deleteEvent = db.prepare<[number]>('DELETE FROM events WHERE id = ?')

  function requireEvent(id: number): EventDetail {
    return reader.get(id) ?? throwNotFound()
  }

  function requireOpenEvent(id: number): EventDetail {
    const event = requireEvent(id)
    if (event.completedAt) throw new AppError('這個行程已完成')
    if (event.cancelledAt) throw new AppError('這個行程已取消')
    return event
  }

  function recordActivity(applicationId: number, timestamp: string): void {
    const { changes } = updateActivity.run(timestamp, applicationId)
    if (changes === 0) throw new AppError('找不到這筆應徵')
  }

  function setState(
    id: number,
    state: { completedAt?: string; cancelledAt?: string },
    updatedAt: string
  ): void {
    updateState.run({ id, completedAt: null, cancelledAt: null, ...state, updatedAt })
  }

  const create = db.transaction((input: CreateEventInput) => {
    const { type, title = '' } = input
    const schedule = toScheduleParams(type, input.schedule)
    requireInterviewType(type, input.interview)

    const applicationId =
      'newApplication' in input ? applications.create(input.newApplication).id : input.applicationId
    const createdAt = now().toISOString()
    recordActivity(applicationId, createdAt)

    const round = type === 'interview' ? getNextRound(reader.listByApplication(applicationId)) : 0
    const eventId = insertEvent.get({
      applicationId,
      type,
      title: title.trim(),
      ...schedule,
      createdAt
    })!
    if (type === 'interview') {
      saveInterview.run(mergeInterview({ ...EMPTY_INTERVIEW, round }, input.interview, eventId))
    }
    return requireEvent(eventId)
  })

  const update = db.transaction((id: number, input: UpdateEventInput) => {
    const event = input.schedule ? requireOpenEvent(id) : requireEvent(id)
    requireInterviewType(event.type, input.interview)

    updateEvent.run({
      id,
      title: (input.title ?? event.title).trim(),
      ...toScheduleParams(event.type, input.schedule ?? event.schedule),
      updatedAt: now().toISOString()
    })
    if (event.interview && input.interview) {
      saveInterview.run(mergeInterview(event.interview, input.interview, id))
    }
    return requireEvent(id)
  })

  const recordResult = db.transaction((id: number, { result, review }: RecordResultInput) => {
    const event = requireEvent(id)
    if (!event.interview) throw new AppError('只有面試可以記錄結果')
    if (event.cancelledAt) throw new AppError('這個行程已取消')
    requireStarted(event, now())

    const recordedAt = now().toISOString()
    updateResult.run(result, id)
    if (review !== undefined) {
      saveInterview.run(mergeInterview(event.interview, { review }, id))
    }
    setState(id, { completedAt: event.completedAt ?? recordedAt }, recordedAt)
    recordActivity(event.applicationId, recordedAt)
    return requireEvent(id)
  })

  const complete = db.transaction((id: number) => {
    const event = requireOpenEvent(id)
    if (event.interview) throw new AppError('請記錄面試結果')
    requireStarted(event, now())

    const completedAt = now().toISOString()
    setState(id, { completedAt }, completedAt)
    recordActivity(event.applicationId, completedAt)
    return requireEvent(id)
  })

  const cancel = db.transaction((id: number) => {
    requireOpenEvent(id)
    const cancelledAt = now().toISOString()
    setState(id, { cancelledAt }, cancelledAt)
    return requireEvent(id)
  })

  const reopen = db.transaction((id: number) => {
    requireEvent(id)
    updateResult.run(null, id)
    setState(id, {}, now().toISOString())
    return requireEvent(id)
  })

  return {
    list: reader.list,
    listForExport: reader.listForExport,
    create,
    update,
    recordResult,
    complete,
    cancel,
    reopen,
    remove: (id) => {
      if (deleteEvent.run(id).changes === 0) throwNotFound()
    }
  }
}

function throwNotFound(): never {
  throw new AppError('找不到這個行程')
}

function requireInterviewType(type: EventType, interview: unknown): void {
  if (interview !== undefined && type !== 'interview') {
    throw new AppError('只有面試可以填寫面試資訊')
  }
}

function requireStarted({ type, schedule }: EventDetail, current: Date): void {
  if (hasDuration(type) && current < new Date(schedule.startsAt)) {
    throw new AppError('行程尚未開始')
  }
}

function mergeInterview(
  current: InterviewFields,
  changes: Partial<InterviewFields> = {},
  eventId: number
): InterviewFields & { eventId: number } {
  const provided = Object.fromEntries(
    Object.entries(changes).filter(([, value]) => value !== undefined)
  )
  const merged = { ...current, ...provided, eventId }
  if (!Number.isSafeInteger(merged.round) || merged.round < 1) {
    throw new AppError('輪次必須是大於 0 的整數')
  }
  return merged
}

function toScheduleParams(type: EventType, schedule: EventSchedule): ScheduleParams {
  if (schedule.isAllDay) {
    if (hasDuration(type)) throw new AppError('面試與測驗必須有開始與結束時間')
    if (!isLocalDate(schedule.startsAt)) throw new AppError('日期格式不正確')
    return { isAllDay: 1, startsAt: schedule.startsAt, endsAt: null, timeZone: null }
  }

  const startsAt = normalizeTimestamp(schedule.startsAt)
  const endsAt = schedule.endsAt === null ? null : normalizeTimestamp(schedule.endsAt)
  if (hasDuration(type)) {
    if (endsAt === null) throw new AppError('面試與測驗必須有開始與結束時間')
    if (endsAt <= startsAt) throw new AppError('結束時間必須晚於開始時間')
  } else if (endsAt !== null) {
    throw new AppError('期限與追蹤不能有結束時間')
  }
  return { isAllDay: 0, startsAt, endsAt, timeZone: requireTimeZone(schedule.timeZone) }
}

/** A uniform format keeps stored timestamps sortable as text. */
function normalizeTimestamp(value: string): string {
  const date = new Date(value)
  // Without an explicit offset, the meaning would depend on the current time zone.
  if (Number.isNaN(date.getTime()) || !/T.*(Z|[+-]\d{2}:\d{2})$/.test(value)) {
    throw new AppError('時間格式不正確')
  }
  return date.toISOString()
}

function requireTimeZone(value: string): string {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value })
  } catch {
    throw new AppError('時區不正確')
  }
  return value
}
