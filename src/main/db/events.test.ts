import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { CreateEventInput, EventSchedule, EventType } from '@shared/events'

import { openDatabase, type Db } from '.'
import { createApplicationsRepository, type ApplicationsRepository } from './applications'
import { createEventsRepository, type EventsRepository } from './events'

const INTERVIEW_TIME: EventSchedule = {
  isAllDay: false,
  startsAt: '2026-12-28T06:00:00.000Z',
  endsAt: '2026-12-28T07:00:00.000Z',
  timeZone: 'Asia/Taipei'
}
const LATER_TIME: EventSchedule = {
  ...INTERVIEW_TIME,
  startsAt: '2026-12-29T06:00:00.000Z',
  endsAt: '2026-12-29T07:00:00.000Z'
}
const POINT_IN_TIME: EventSchedule = { ...INTERVIEW_TIME, endsAt: null }
const ALL_DAY: EventSchedule = {
  isAllDay: true,
  startsAt: '2026-12-31',
  endsAt: null,
  timeZone: null
}

describe('events repository', () => {
  let db: Db
  let applications: ApplicationsRepository
  let events: EventsRepository
  let currentTime: Date
  let applicationId: number

  beforeEach(() => {
    db = openDatabase(':memory:')
    currentTime = new Date('2026-12-24T01:00:00.000Z')
    const now = (): Date => currentTime
    applications = createApplicationsRepository(db, now)
    events = createEventsRepository(db, applications, now)
    applicationId = applications.create({
      company: 'Acme',
      title: 'Engineer',
      stage: 'applied'
    }).id
  })
  afterEach(() => db.close())

  function add(type: EventType = 'interview', schedule = INTERVIEW_TIME): number {
    return events.create({ applicationId, type, schedule }).id
  }

  function setTime(timestamp: string): void {
    currentTime = new Date(timestamp)
  }

  function lastActivity(): string {
    return applications.get(applicationId)!.lastActivityAt
  }

  function count(table: string): unknown {
    return db.prepare(`SELECT count(*) FROM ${table}`).pluck().get()
  }

  describe('create', () => {
    it.each<[EventType, EventSchedule]>([
      ['interview', INTERVIEW_TIME],
      ['assessment', INTERVIEW_TIME],
      ['deadline', ALL_DAY],
      ['deadline', POINT_IN_TIME],
      ['follow_up', ALL_DAY],
      ['follow_up', POINT_IN_TIME]
    ])('should store the schedule when the type is %s', (type, schedule) => {
      const created = events.create({ applicationId, type, title: ' Final ', schedule })

      expect(created).toMatchObject({
        applicationId,
        company: 'Acme',
        applicationTitle: 'Engineer',
        type,
        title: 'Final',
        schedule,
        completedAt: null,
        cancelledAt: null
      })
      expect(applications.get(applicationId)!.events).toEqual([created])
      const { interview, ...summary } = created
      expect(interview === null).toBe(type !== 'interview')
      expect(events.list()).toEqual([summary])
    })

    it('should store timestamps in UTC when they are provided with an offset', () => {
      const { schedule } = events.create({
        applicationId,
        type: 'interview',
        schedule: {
          ...INTERVIEW_TIME,
          startsAt: '2026-12-28T14:00:00+08:00',
          endsAt: '2026-12-28T15:00:00+08:00'
        }
      })
      expect(schedule).toEqual(INTERVIEW_TIME)
    })

    it('given earlier interviews, when no round is provided, then the next round is assigned', () => {
      const first = add()
      events.cancel(add())
      expect(events.create({ applicationId, type: 'interview', schedule: LATER_TIME }).round).toBe(
        2
      )
      events.update(first, { interview: { round: 4 } })
      expect(
        events.create({
          applicationId,
          type: 'interview',
          schedule: LATER_TIME,
          interview: { format: 'video', location: 'https://meet.example.com' }
        }).interview
      ).toEqual({
        round: 5,
        format: 'video',
        location: 'https://meet.example.com',
        interviewers: '',
        preparationNotes: '',
        review: ''
      })
    })

    it('should update the last activity time when an event is created', () => {
      setTime('2026-12-25T01:00:00.000Z')
      add()
      expect(lastActivity()).toBe('2026-12-25T01:00:00.000Z')
    })

    it('given a new application, when the event is created, then both are saved', () => {
      const created = events.create({
        newApplication: { company: 'Globex', title: 'Designer', stage: 'interviewing' },
        type: 'interview',
        schedule: INTERVIEW_TIME
      })
      expect(created).toMatchObject({ company: 'Globex', applicationTitle: 'Designer', round: 1 })
      expect(applications.get(created.applicationId)!.stage).toBe('interviewing')
    })

    it('given a new application, when saving the event fails, then the application is not saved', () => {
      db.exec(`CREATE TRIGGER fail BEFORE INSERT ON interviews
        BEGIN SELECT RAISE(ABORT, 'disk error'); END`)
      expect(() =>
        events.create({
          newApplication: { company: 'Globex', title: 'Designer', stage: 'saved' },
          type: 'interview',
          schedule: INTERVIEW_TIME
        })
      ).toThrow('disk error')
      expect(applications.list()).toHaveLength(1)
      expect(count('events')).toBe(0)
    })

    it.each<[string, Omit<CreateEventInput, 'applicationId' | 'newApplication'>]>([
      ['an interview is all-day', { type: 'interview', schedule: ALL_DAY }],
      ['an assessment has no end', { type: 'assessment', schedule: POINT_IN_TIME }],
      [
        'the end equals the start',
        {
          type: 'interview',
          schedule: { ...INTERVIEW_TIME, endsAt: INTERVIEW_TIME.startsAt } as EventSchedule
        }
      ],
      ['a deadline has an end', { type: 'deadline', schedule: INTERVIEW_TIME }],
      [
        'a date does not exist',
        { type: 'deadline', schedule: { ...ALL_DAY, startsAt: '2026-02-30' } as EventSchedule }
      ],
      [
        'a timestamp has no offset',
        {
          type: 'deadline',
          schedule: { ...POINT_IN_TIME, startsAt: '2026-12-28T06:00:00' } as EventSchedule
        }
      ],
      [
        'the time zone is unknown',
        { type: 'deadline', schedule: { ...POINT_IN_TIME, timeZone: 'Mars/Base' } as EventSchedule }
      ],
      [
        'a deadline has interview fields',
        { type: 'deadline', schedule: ALL_DAY, interview: { round: 1 } }
      ],
      [
        'the round is zero',
        { type: 'interview', schedule: INTERVIEW_TIME, interview: { round: 0 } }
      ]
    ])('should reject the event when %s', (_, input) => {
      expect(() => events.create({ applicationId, ...input })).toThrow(
        expect.objectContaining({ name: 'AppError' })
      )
      expect(count('events')).toBe(0)
    })

    it('should reject the event when the application does not exist', () => {
      expect(() =>
        events.create({ applicationId: 99, type: 'deadline', schedule: ALL_DAY })
      ).toThrow('找不到這筆應徵')
    })
  })

  describe('list', () => {
    it('should include the format and location but not the notes when the event is an interview', () => {
      events.create({
        applicationId,
        type: 'interview',
        schedule: INTERVIEW_TIME,
        interview: {
          format: 'video',
          location: 'https://meet.example.com',
          preparationNotes: 'Portfolio',
          review: 'Went well'
        }
      })

      const [summary] = events.list()
      expect(summary).toMatchObject({ format: 'video', location: 'https://meet.example.com' })
      expect(summary).not.toHaveProperty('interview')
      expect(summary).not.toHaveProperty('preparationNotes')
      expect(summary).not.toHaveProperty('review')
    })

    it('should return an empty location when the interview has none', () => {
      add()
      expect(events.list()).toMatchObject([{ format: null, location: '' }])
    })

    it.each<[EventType, EventSchedule]>([
      ['assessment', INTERVIEW_TIME],
      ['deadline', ALL_DAY],
      ['follow_up', ALL_DAY]
    ])('should return null for the format and location when the type is %s', (type, schedule) => {
      add(type, schedule)
      expect(events.list()).toMatchObject([{ format: null, location: null }])
    })

    it('given a listed interview, when its meeting link is edited, then the list returns the new link', () => {
      const id = add()
      events.update(id, { interview: { format: 'video', location: 'https://meet.example.com' } })
      expect(events.list()).toMatchObject([
        { id, format: 'video', location: 'https://meet.example.com' }
      ])
    })
  })

  describe('update', () => {
    it('should not change omitted fields or the last activity time when only some fields are provided', () => {
      const { id } = events.create({
        applicationId,
        type: 'interview',
        title: 'Manager',
        schedule: INTERVIEW_TIME,
        interview: { interviewers: 'Ann', preparationNotes: 'Portfolio' }
      })
      const activity = lastActivity()
      setTime('2026-12-25T01:00:00.000Z')

      expect(events.update(id, { interview: { preparationNotes: 'Demo' } })).toMatchObject({
        title: 'Manager',
        schedule: INTERVIEW_TIME,
        interview: { round: 1, interviewers: 'Ann', preparationNotes: 'Demo' }
      })
      expect(lastActivity()).toBe(activity)
    })

    it('given an open event, when it is rescheduled, then only the schedule changes', () => {
      const id = add()
      expect(events.update(id, { schedule: LATER_TIME })).toMatchObject({
        schedule: LATER_TIME,
        round: 1
      })
    })

    it('given an all-day deadline, when it is given a time, then it becomes a timed deadline', () => {
      const id = add('deadline', ALL_DAY)
      expect(events.update(id, { schedule: POINT_IN_TIME }).schedule).toEqual(POINT_IN_TIME)
    })

    it('should reject rescheduling but allow notes when the event is completed', () => {
      const id = add()
      setTime('2026-12-28T08:00:00.000Z')
      events.recordResult(id, { result: 'passed' })

      expect(() => events.update(id, { schedule: LATER_TIME })).toThrow('這個行程已完成')
      expect(events.update(id, { interview: { review: 'Went well' } })).toMatchObject({
        result: 'passed',
        interview: { review: 'Went well' }
      })
    })
  })

  describe('completion and cancellation', () => {
    it('given a started interview, when a result is recorded, then it is completed and counts as activity', () => {
      const id = add()
      setTime('2026-12-28T06:30:00.000Z')

      expect(events.recordResult(id, { result: 'waiting', review: 'Went well' })).toMatchObject({
        result: 'waiting',
        completedAt: '2026-12-28T06:30:00.000Z',
        interview: { review: 'Went well' }
      })
      expect(lastActivity()).toBe('2026-12-28T06:30:00.000Z')
    })

    it('given a recorded result, when it is replaced, then the completion time and review are kept', () => {
      const id = add()
      setTime('2026-12-28T08:00:00.000Z')
      events.recordResult(id, { result: 'waiting', review: 'Went well' })
      setTime('2026-12-30T08:00:00.000Z')

      expect(events.recordResult(id, { result: 'passed' })).toMatchObject({
        result: 'passed',
        completedAt: '2026-12-28T08:00:00.000Z',
        interview: { review: 'Went well' }
      })
      expect(lastActivity()).toBe('2026-12-30T08:00:00.000Z')
    })

    it('should roll back the result when completing the interview fails', () => {
      const id = add()
      setTime('2026-12-28T08:00:00.000Z')
      db.exec(`CREATE TRIGGER fail BEFORE UPDATE OF completed_at ON events
        BEGIN SELECT RAISE(ABORT, 'disk error'); END`)
      expect(() => events.recordResult(id, { result: 'passed' })).toThrow('disk error')
      expect(events.list()).toMatchObject([{ result: null, completedAt: null }])
    })

    it('should not allow completion when an interview or assessment has not started', () => {
      const interview = add()
      const assessment = add('assessment')
      expect(() => events.recordResult(interview, { result: 'passed' })).toThrow('行程尚未開始')
      expect(() => events.complete(assessment)).toThrow('行程尚未開始')
    })

    it('should allow completion when a deadline is still in the future', () => {
      const id = add('deadline', ALL_DAY)
      setTime('2026-12-25T01:00:00.000Z')
      expect(events.complete(id).completedAt).toBe('2026-12-25T01:00:00.000Z')
      expect(lastActivity()).toBe('2026-12-25T01:00:00.000Z')
    })

    it('should reject the operation when it does not match the event type', () => {
      const interview = add()
      const deadline = add('deadline', ALL_DAY)
      expect(() => events.complete(interview)).toThrow('請記錄面試結果')
      expect(() => events.recordResult(deadline, { result: 'passed' })).toThrow(
        '只有面試可以記錄結果'
      )
    })

    it('given an open event, when it is cancelled and reopened, then it is open again without counting as activity', () => {
      const id = add()
      const activity = lastActivity()
      setTime('2026-12-25T01:00:00.000Z')

      expect(events.cancel(id).cancelledAt).toBe('2026-12-25T01:00:00.000Z')
      expect(() => events.cancel(id)).toThrow('這個行程已取消')
      expect(events.reopen(id)).toMatchObject({ cancelledAt: null, completedAt: null })
      expect(lastActivity()).toBe(activity)
    })

    it('given a completed interview, when it is reopened, then the result is cleared but the review is kept', () => {
      const id = add()
      setTime('2026-12-28T08:00:00.000Z')
      events.recordResult(id, { result: 'failed', review: 'Too hard' })
      expect(events.reopen(id)).toMatchObject({
        result: null,
        completedAt: null,
        interview: { review: 'Too hard' }
      })
    })
  })

  describe('remove', () => {
    it('should delete the interview data when the event is removed', () => {
      events.remove(add())
      expect([count('events'), count('interviews')]).toEqual([0, 0])
    })

    it('should delete every event when the application is removed', () => {
      add()
      add('deadline', ALL_DAY)
      applications.remove(applicationId)
      expect([count('events'), count('interviews')]).toEqual([0, 0])
    })
  })

  it('should throw when the event does not exist', () => {
    const operations = [
      () => events.update(99, {}),
      () => events.recordResult(99, { result: 'passed' }),
      () => events.complete(99),
      () => events.cancel(99),
      () => events.reopen(99),
      () => events.remove(99)
    ]
    for (const operation of operations) expect(operation).toThrow('找不到這個行程')
  })

  it.each([
    [
      'an interview has no end',
      "'interview', 0, '2026-12-28T06:00:00.000Z', NULL, 'UTC', NULL, NULL"
    ],
    [
      'a deadline has an end',
      "'deadline', 0, '2026-12-28T06:00:00.000Z', '2026-12-28T07:00:00.000Z', 'UTC', NULL, NULL"
    ],
    [
      'the end is before the start',
      "'interview', 0, '2026-12-28T06:00:00.000Z', '2026-12-28T05:00:00.000Z', 'UTC', NULL, NULL"
    ],
    ['an all-day event has a time zone', "'deadline', 1, '2026-12-28', NULL, 'UTC', NULL, NULL"],
    [
      'an all-day event has a time',
      "'deadline', 1, '2026-12-28T06:00:00.000Z', NULL, NULL, NULL, NULL"
    ],
    [
      'an event is both completed and cancelled',
      "'deadline', 1, '2026-12-28', NULL, NULL, 'x', 'x'"
    ]
  ])('should be rejected by the database when %s', (_, values) => {
    expect(() =>
      db.exec(`INSERT INTO events
        (application_id, type, is_all_day, starts_at, ends_at, time_zone, completed_at,
         cancelled_at, created_at, updated_at)
        VALUES (${applicationId}, ${values}, 'x', 'x')`)
    ).toThrow('CHECK constraint failed')
  })
})
