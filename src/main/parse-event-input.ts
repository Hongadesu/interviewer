import {
  EVENT_TYPES,
  INTERVIEW_FORMATS,
  INTERVIEW_RESULTS,
  type CreateEventInput,
  type EventSchedule,
  type InterviewFields,
  type RecordResultInput,
  type UpdateEventInput
} from '@shared/events'
import { parseCreateInput as parseCreateApplicationInput } from './parse-application-input'
import {
  parseId,
  parseNullable,
  parseOneOf,
  parseOptional,
  parseRecord,
  parseString,
  throwInvalid
} from './parse-input'

// Schedules and rounds are checked further by the repository, which knows the event type.

export function parseCreateEventInput(value: unknown): CreateEventInput {
  const input = parseRecord(value)
  const fields = {
    type: parseOneOf(input.type, EVENT_TYPES),
    title: parseOptional(input.title, parseString),
    schedule: parseSchedule(input.schedule),
    interview: parseOptional(input.interview, parseInterview)
  }

  if (input.newApplication === undefined) {
    return { ...fields, applicationId: parseId(input.applicationId) }
  }
  if (input.applicationId !== undefined) throwInvalid()
  return { ...fields, newApplication: parseCreateApplicationInput(input.newApplication) }
}

export function parseUpdateEventInput(value: unknown): UpdateEventInput {
  const input = parseRecord(value)
  return {
    title: parseOptional(input.title, parseString),
    schedule: parseOptional(input.schedule, parseSchedule),
    interview: parseOptional(input.interview, parseInterview)
  }
}

export function parseRecordResultInput(value: unknown): RecordResultInput {
  const input = parseRecord(value)
  return {
    result: parseOneOf(input.result, INTERVIEW_RESULTS),
    review: parseOptional(input.review, parseString)
  }
}

function parseSchedule(value: unknown): EventSchedule {
  const { isAllDay, startsAt, endsAt, timeZone } = parseRecord(value)

  if (isAllDay === true) {
    if (endsAt !== null || timeZone !== null) throwInvalid()
    return { isAllDay, startsAt: parseString(startsAt), endsAt, timeZone }
  }
  if (isAllDay !== false) throwInvalid()
  return {
    isAllDay,
    startsAt: parseString(startsAt),
    endsAt: parseNullable(endsAt, parseString),
    timeZone: parseString(timeZone)
  }
}

function parseInterview(value: unknown): Partial<InterviewFields> {
  const input = parseRecord(value)
  return {
    round: parseOptional(input.round, parseNumber),
    format: parseOptional(input.format, (format) =>
      parseNullable(format, (present) => parseOneOf(present, INTERVIEW_FORMATS))
    ),
    location: parseOptional(input.location, parseString),
    interviewers: parseOptional(input.interviewers, parseString),
    preparationNotes: parseOptional(input.preparationNotes, parseString),
    review: parseOptional(input.review, parseString)
  }
}

function parseNumber(value: unknown): number {
  return typeof value === 'number' ? value : throwInvalid()
}
