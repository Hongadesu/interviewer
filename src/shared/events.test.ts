import { afterEach, describe, expect, it } from 'vitest'
import {
  findConflicts,
  findNextEvent,
  getEventStatus,
  getNextRound,
  getStartTime,
  type EventSchedule,
  type EventSummary,
  type EventType
} from './events'

function at(hour: number, minute = 0, day = 24): string {
  return new Date(2026, 11, day, hour, minute).toISOString()
}

function timed(startsAt: string, endsAt: string | null = null): EventSchedule {
  return { isAllDay: false, startsAt, endsAt, timeZone: 'Asia/Taipei' }
}

function allDay(startsAt: string): EventSchedule {
  return { isAllDay: true, startsAt, endsAt: null, timeZone: null }
}

function build(
  id: number,
  type: EventType,
  schedule: EventSchedule,
  overrides: Partial<EventSummary> = {}
): EventSummary {
  return {
    id,
    applicationId: 1,
    company: 'Acme',
    applicationTitle: 'Engineer',
    type,
    title: '',
    schedule,
    completedAt: null,
    cancelledAt: null,
    round: null,
    result: null,
    format: null,
    location: type === 'interview' ? '' : null,
    ...overrides
  }
}

describe('getEventStatus', () => {
  const interview = build(1, 'interview', timed(at(14), at(15)))

  it.each([
    ['before it starts', new Date(2026, 11, 24, 13), 'upcoming'],
    ['while it is in progress', new Date(2026, 11, 24, 14, 59, 59, 999), 'upcoming'],
    ['exactly when it ends', new Date(2026, 11, 24, 15), 'pending']
  ])('given an interview, when checked %s, then it is correctly classified', (_, now, status) => {
    expect(getEventStatus(interview, now)).toBe(status)
  })

  it.each([
    ['on its day', new Date(2026, 11, 24, 23, 59, 59, 999), 'upcoming'],
    ['on the next day', new Date(2026, 11, 25), 'overdue']
  ])(
    'given an all-day deadline, when checked %s, then it is correctly classified',
    (_, now, status) => {
      expect(getEventStatus(build(1, 'deadline', allDay('2026-12-24')), now)).toBe(status)
    }
  )

  it('should be overdue when the time of a timed follow-up has passed', () => {
    const followUp = build(1, 'follow_up', timed(at(14)))
    expect(getEventStatus(followUp, new Date(2026, 11, 24, 13, 59))).toBe('upcoming')
    expect(getEventStatus(followUp, new Date(2026, 11, 24, 14))).toBe('overdue')
  })

  it('should not depend on the time when the event is completed or cancelled', () => {
    const later = new Date(2027, 0, 1)
    expect(getEventStatus({ ...interview, completedAt: at(15) }, later)).toBe('completed')
    expect(getEventStatus({ ...interview, cancelledAt: at(10) }, later)).toBe('cancelled')
  })
})

describe('findConflicts', () => {
  const target = { id: 1, schedule: timed(at(14), at(15)) }

  it.each<[string, EventSummary, boolean]>([
    ['partially overlaps', build(2, 'interview', timed(at(14, 30), at(15, 30))), true],
    ['contains the target', build(2, 'assessment', timed(at(13), at(16))), true],
    ['is inside the target', build(2, 'interview', timed(at(14, 15), at(14, 30))), true],
    ['starts when the target ends', build(2, 'interview', timed(at(15), at(16))), false],
    ['ends when the target starts', build(2, 'interview', timed(at(13), at(14))), false],
    ['is a timed deadline', build(2, 'deadline', timed(at(14, 30))), false],
    ['is an all-day follow-up', build(2, 'follow_up', allDay('2026-12-24')), false],
    ['is cancelled', build(2, 'interview', timed(at(14), at(15)), { cancelledAt: at(10) }), false],
    ['is the target itself', build(1, 'interview', timed(at(14), at(15))), false]
  ])('given another event, when it %s, then conflicts are reported correctly', (_, other, hit) => {
    expect(findConflicts(target, [other])).toEqual(hit ? [other] : [])
  })

  it('should not report conflicts when the target is cancelled', () => {
    const other = build(2, 'interview', timed(at(14), at(15)))
    expect(findConflicts({ ...target, cancelledAt: at(10) }, [other])).toEqual([])
  })

  it('should report conflicts when the target has not been saved', () => {
    const other = build(2, 'interview', timed(at(14), at(15)))
    expect(findConflicts({ schedule: target.schedule }, [other])).toEqual([other])
  })
})

describe('findNextEvent', () => {
  const now = new Date(2026, 11, 24, 12)

  it('should return the earliest upcoming event when others are finished, cancelled, or later', () => {
    const next = build(5, 'interview', timed(at(14), at(15)))
    const events = [
      build(1, 'interview', timed(at(9, 0, 26), at(10, 0, 26))),
      build(2, 'interview', timed(at(9), at(10))),
      build(3, 'interview', timed(at(13), at(14)), { cancelledAt: at(10) }),
      build(4, 'deadline', allDay('2026-12-25')),
      next
    ]
    expect(findNextEvent(events, now)).toBe(next)
  })

  it('should return nothing when no event is upcoming', () => {
    expect(findNextEvent([build(1, 'deadline', allDay('2026-12-23'))], now)).toBeUndefined()
  })
})

describe('getNextRound', () => {
  it('should follow the highest round that was not cancelled when interviews exist', () => {
    expect(getNextRound([])).toBe(1)
    expect(
      getNextRound([
        { round: 2, cancelledAt: null },
        { round: 1, cancelledAt: null },
        { round: 3, cancelledAt: at(10) },
        { round: null, cancelledAt: null }
      ])
    ).toBe(3)
  })
})

describe('time zone changes', () => {
  const originalTimeZone = process.env.TZ
  afterEach(() => {
    if (originalTimeZone === undefined) delete process.env.TZ
    else process.env.TZ = originalTimeZone
  })

  it('given an all-day event and an interview, when the time zone changes, then the date and the instant stay the same', () => {
    const interview = timed('2026-12-24T06:00:00.000Z', '2026-12-24T07:00:00.000Z')
    const readLocal = (schedule: EventSchedule): number[] => {
      const date = new Date(getStartTime(schedule))
      return [date.getDate(), date.getHours()]
    }

    process.env.TZ = 'Asia/Taipei'
    const instant = getStartTime(interview)
    expect(readLocal(interview)).toEqual([24, 14])
    expect(readLocal(allDay('2026-12-24'))).toEqual([24, 0])

    process.env.TZ = 'America/Los_Angeles'
    expect(getStartTime(interview)).toBe(instant)
    expect(readLocal(interview)).toEqual([23, 22])
    expect(readLocal(allDay('2026-12-24'))).toEqual([24, 0])
  })
})
