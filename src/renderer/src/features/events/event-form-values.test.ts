import { describe, expect, it } from 'vitest'
import type { EventDetail } from '@shared/events'
import {
  changeStartTime,
  createFormValues,
  getEndDayOffset,
  getSchedule,
  toCreateInput,
  toFormValues,
  toUpdateInput,
  validateEvent,
  type EventFormValues
} from './event-form-values'

const DEFAULTS = { startsAt: new Date(2026, 11, 28, 14), applicationId: 1 }

function build(overrides: Partial<EventFormValues> = {}): EventFormValues {
  return { ...createFormValues(DEFAULTS), ...overrides }
}

const INTERVIEW: EventDetail = {
  id: 5,
  applicationId: 1,
  company: 'Acme',
  applicationTitle: 'Engineer',
  type: 'interview',
  title: 'Manager',
  schedule: {
    isAllDay: false,
    startsAt: new Date(2026, 11, 28, 14).toISOString(),
    endsAt: new Date(2026, 11, 28, 15).toISOString(),
    timeZone: 'America/New_York'
  },
  completedAt: null,
  cancelledAt: null,
  round: 2,
  result: null,
  interview: {
    round: 2,
    format: 'video',
    location: '',
    interviewers: 'Ann',
    preparationNotes: 'Portfolio',
    review: ''
  }
}

describe('times', () => {
  it('should last 60 minutes when an interview is created', () => {
    expect(build()).toMatchObject({ date: '2026-12-28', startTime: '14:00', endTime: '15:00' })
  })

  it('should keep the duration when the start changes', () => {
    expect(changeStartTime({ startTime: '14:00', endTime: '15:30' }, '09:15')).toEqual({
      startTime: '09:15',
      endTime: '10:45'
    })
    expect(changeStartTime({ startTime: '14:00', endTime: '15:00' }, '23:30')).toEqual({
      startTime: '23:30',
      endTime: '00:30'
    })
  })

  it('should not change the end when the start is incomplete', () => {
    expect(changeStartTime({ startTime: '14:00', endTime: '15:00' }, '')).toEqual({
      startTime: '',
      endTime: '15:00'
    })
  })

  it('given an end before the start, when the schedule is built, then it ends on the next day', () => {
    const values = build({ startTime: '23:00', endTime: '01:00' })
    expect(getEndDayOffset(values)).toBe(1)
    expect(getSchedule(values)).toMatchObject({
      startsAt: new Date(2026, 11, 28, 23).toISOString(),
      endsAt: new Date(2026, 11, 29, 1).toISOString()
    })
  })

  it('should have no end when the type is a deadline or follow-up', () => {
    expect(getSchedule(build({ type: 'deadline' }))).toEqual({
      isAllDay: true,
      startsAt: '2026-12-28',
      endsAt: null,
      timeZone: null
    })
    expect(getSchedule(build({ type: 'follow_up', isAllDay: false }))).toMatchObject({
      startsAt: new Date(2026, 11, 28, 14).toISOString(),
      endsAt: null
    })
  })
})

describe('validateEvent', () => {
  it.each<[string, Partial<EventFormValues>, string[]]>([
    ['everything is filled in', {}, []],
    ['no application is chosen', { applicationId: null }, ['application']],
    [
      'a new application is incomplete',
      { newApplication: { company: ' ', title: '', stage: null } },
      ['company', 'jobTitle']
    ],
    ['the date is missing', { date: '' }, ['date']],
    ['the times are missing', { startTime: '', endTime: '' }, ['startTime', 'endTime']],
    ['the end equals the start', { endTime: '14:00' }, ['endTime']],
    ['the round is invalid', { round: '0' }, ['round']],
    ['an all-day deadline has no time', { type: 'deadline', startTime: '', endTime: '' }, []],
    [
      'a timed deadline has no time',
      { type: 'deadline', isAllDay: false, startTime: '', endTime: '' },
      ['startTime']
    ]
  ])('given form values, when %s, then the matching errors are reported', (_, values, fields) => {
    expect(Object.keys(validateEvent(build(values)))).toEqual(fields)
  })
})

describe('toCreateInput', () => {
  it('should leave the round to the main process when it was not edited', () => {
    expect(toCreateInput(build({ title: ' Manager ' }))).toMatchObject({
      applicationId: 1,
      type: 'interview',
      title: 'Manager'
    })
    expect(toCreateInput(build()).interview).not.toHaveProperty('round')
    expect(toCreateInput(build({ round: '3' })).interview).toMatchObject({ round: 3 })
  })

  it('should not include interview fields when the type is not an interview', () => {
    const input = toCreateInput(build({ type: 'deadline', location: 'Taipei' }))
    expect(input).not.toHaveProperty('interview')
  })

  it.each([
    ['interview', 'interviewing'],
    ['deadline', 'saved']
  ] as const)(
    'given a new application, when the type is %s, then its stage defaults to %s',
    (type, stage) => {
      const newApplication = { company: ' Globex ', title: 'Designer', stage: null }
      const input = toCreateInput(build({ type, newApplication }))
      expect(input).toMatchObject({
        newApplication: { company: 'Globex', title: 'Designer', stage }
      })
      expect(input).not.toHaveProperty('applicationId')
    }
  )
})

describe('toUpdateInput', () => {
  it('should not include the schedule when it was not changed', () => {
    const values = { ...toFormValues(INTERVIEW), preparationNotes: 'Demo' }
    expect(toUpdateInput(values, INTERVIEW)).toEqual({
      title: 'Manager',
      interview: { ...INTERVIEW.interview, preparationNotes: 'Demo' }
    })
  })

  it('given an event over several days, when only its date changes, then it keeps its length', () => {
    const event: EventDetail = {
      ...INTERVIEW,
      schedule: {
        isAllDay: false,
        startsAt: new Date(2026, 11, 28, 14).toISOString(),
        endsAt: new Date(2026, 11, 31, 9).toISOString(),
        timeZone: 'Asia/Taipei'
      }
    }
    expect(toUpdateInput(toFormValues(event), event)).not.toHaveProperty('schedule')
    expect(
      toUpdateInput({ ...toFormValues(event), date: '2026-12-29' }, event).schedule
    ).toMatchObject({ endsAt: new Date(2027, 0, 1, 9).toISOString() })
  })

  it('should include the schedule when the time was changed', () => {
    const values = { ...toFormValues(INTERVIEW), date: '2026-12-29' }
    expect(toUpdateInput(values, INTERVIEW).schedule).toMatchObject({
      startsAt: new Date(2026, 11, 29, 14).toISOString(),
      endsAt: new Date(2026, 11, 29, 15).toISOString()
    })
  })
})
