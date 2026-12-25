import { afterEach, describe, expect, it, vi } from 'vitest'
import { STAGES, type ApplicationSummary, type Stage } from './applications'
import type { EventSchedule, EventSummary, EventType } from './events'
import { ACTION_STATUSES } from './guidance'
import { toLocalDate } from './local-date'
import { AGENDA_DAYS, getToday, type AgendaItem, type Today } from './today'

const NOW = new Date(2026, 11, 28, 12)

function at(days: number, hour = 12): Date {
  return new Date(2026, 11, 28 + days, hour)
}

function application(
  id: number,
  stage: Stage,
  { activity = -1 }: { activity?: number } = {}
): ApplicationSummary {
  return {
    id,
    company: `Company ${id}`,
    title: 'Engineer',
    stage,
    outcome: stage === 'closed' ? 'rejected' : null,
    stageEnteredAt: at(-60).toISOString(),
    lastActivityAt: at(activity).toISOString()
  }
}

let nextId = 1

function event(
  applicationId: number,
  type: EventType,
  schedule: EventSchedule,
  overrides: Partial<EventSummary> = {}
): EventSummary {
  return {
    id: nextId++,
    applicationId,
    company: `Company ${applicationId}`,
    applicationTitle: 'Engineer',
    type,
    title: '',
    schedule,
    completedAt: null,
    cancelledAt: null,
    round: type === 'interview' ? 1 : null,
    result: null,
    format: null,
    location: type === 'interview' ? '' : null,
    ...overrides
  }
}

function between(start: Date, end: Date | null): EventSchedule {
  return {
    isAllDay: false,
    startsAt: start.toISOString(),
    endsAt: end && end.toISOString(),
    timeZone: 'Asia/Taipei'
  }
}

function allDay(days: number): EventSchedule {
  return { isAllDay: true, startsAt: toLocalDate(at(days)), endsAt: null, timeZone: null }
}

function interview(
  applicationId: number,
  days: number,
  hour = 14,
  overrides: Partial<EventSummary> = {}
): EventSummary {
  return event(applicationId, 'interview', between(at(days, hour), at(days, hour + 1)), overrides)
}

function failedInterview(applicationId: number, days: number): EventSummary {
  return interview(applicationId, days, 14, {
    result: 'failed',
    completedAt: at(days, 16).toISOString()
  })
}

function getEventIds(items: AgendaItem[]): number[] {
  return items.map((item) => item.event.id)
}

function getDayCounts({ agenda }: Today): number[] {
  return agenda.days.map(({ items }) => items.length)
}

function getApplicationIds(items: Today['needsAction']): number[] {
  return items.map((item) => item.application.id)
}

function sum(counts: Record<string, number>): number {
  return Object.values(counts).reduce((total, count) => total + count, 0)
}

afterEach(() => vi.unstubAllEnvs())

describe('counts', () => {
  const applications = [
    application(1, 'saved'),
    application(2, 'applied', { activity: -9 }),
    application(3, 'applied'),
    application(4, 'interviewing'),
    application(5, 'interviewing'),
    application(6, 'offer'),
    application(7, 'closed')
  ]
  const events = [
    interview(4, -3),
    interview(4, -2),
    failedInterview(5, -1),
    interview(1, 2),
    interview(7, -1),
    interview(7, 3)
  ]
  const today = getToday(applications, events, NOW)

  it('should count every stage when applications are given', () => {
    expect(today.stageCounts).toEqual({
      saved: 1,
      applied: 2,
      interviewing: 2,
      offer: 1,
      closed: 1
    })
  })

  it('should match the number of open applications when stages and statuses are totalled', () => {
    expect(sum(today.statusCounts)).toBe(6)
    expect(sum(today.stageCounts) - today.stageCounts.closed).toBe(6)
  })

  it('should list as many applications as counted when several events of one have passed', () => {
    expect(getApplicationIds(today.needsAction)).toEqual([4, 1, 5])
    expect(today.statusCounts.needs_action).toBe(3)
    expect(getApplicationIds(today.stale)).toEqual([2])
    expect(today.statusCounts.stale).toBe(1)
  })

  it('should return zero for everything when there are no applications', () => {
    const empty = getToday([], [], NOW)
    expect(Object.keys(empty.stageCounts)).toEqual([...STAGES])
    expect(Object.keys(empty.statusCounts)).toEqual([...ACTION_STATUSES])
    expect(sum(empty.stageCounts) + sum(empty.statusCounts)).toBe(0)
    expect(getDayCounts(empty)).toEqual(Array(AGENDA_DAYS).fill(0))
  })
})

describe('needsAction', () => {
  it('should put the longest overdue first and failed interviews last when sorted', () => {
    const applications = [1, 2, 3, 4, 5, 6].map((id) =>
      application(id, id === 4 ? 'applied' : 'interviewing')
    )
    const events = [
      failedInterview(1, -20),
      interview(2, -1, 9),
      event(3, 'deadline', allDay(-1)),
      interview(4, 1),
      event(5, 'follow_up', between(at(-5), null)),
      failedInterview(6, -30)
    ]
    const { needsAction } = getToday(applications, events, NOW)
    expect(getApplicationIds(needsAction)).toEqual([5, 3, 2, 4, 6, 1])
  })

  it('should count the other events when passed and misplaced ones exist together', () => {
    const earliest = interview(1, -4)
    const events = [
      interview(1, 2),
      event(1, 'deadline', allDay(-1)),
      earliest,
      event(1, 'follow_up', allDay(3)),
      interview(1, -6, 14, { cancelledAt: at(-7).toISOString() })
    ]
    const { needsAction } = getToday([application(1, 'applied')], events, NOW)
    expect(needsAction).toMatchObject([
      { guidance: { reason: { kind: 'event_passed', event: earliest } }, otherEventCount: 2 }
    ])
  })

  it('should not report other events when only a failed interview needs action', () => {
    const { needsAction } = getToday(
      [application(1, 'interviewing')],
      [failedInterview(1, -1)],
      NOW
    )
    expect(needsAction).toMatchObject([{ otherEventCount: 0 }])
  })
})

describe('stale', () => {
  it('should put the longest inactive first when sorted', () => {
    const applications = [
      application(1, 'applied', { activity: -7 }),
      application(2, 'interviewing', { activity: -30 }),
      application(3, 'applied', { activity: -12 }),
      application(4, 'applied', { activity: -6 })
    ]
    expect(getApplicationIds(getToday(applications, [], NOW).stale)).toEqual([2, 3, 1])
  })
})

describe('agenda', () => {
  const applications = [application(1, 'interviewing'), application(2, 'closed')]

  it('should cover seven days across a year boundary when starting late in December', () => {
    expect(getToday([], [], NOW).agenda.days.map(({ date }) => date)).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03'
    ])
  })

  it('should include the last moment of the seventh day but not the eighth day', () => {
    const last = event(1, 'follow_up', between(new Date(2027, 0, 3, 23, 59), null))
    const events = [last, event(1, 'follow_up', between(at(7, 0), null)), interview(1, 7)]
    const { agenda } = getToday(applications, events, NOW)
    expect(getEventIds(agenda.days[6].items)).toEqual([last.id])
    expect(getDayCounts(getToday(applications, events, NOW))).toEqual([0, 0, 0, 0, 0, 0, 1])
  })

  it('should count both sides when an application has passed and upcoming events', () => {
    const today = getToday(applications, [interview(1, -2), interview(1, 3)], NOW)
    expect(today.agenda.passed).toHaveLength(1)
    expect(getDayCounts(today)).toEqual([0, 0, 0, 1, 0, 0, 0])
    expect(today.needsAction).toHaveLength(1)
  })

  it('should list an event of today as passed only when its time is over', () => {
    const passed = interview(1, 0, 9)
    const upcoming = interview(1, 0, 15)
    const dueToday = event(1, 'deadline', allDay(0))
    const { agenda } = getToday(applications, [upcoming, passed, dueToday], NOW)
    expect(getEventIds(agenda.passed)).toEqual([passed.id])
    expect(getEventIds(agenda.days[0].items)).toEqual([dueToday.id, upcoming.id])
  })

  it('should include passed events earliest first when they are months old', () => {
    const recent = event(1, 'deadline', allDay(-1))
    const old = interview(1, -200)
    const { passed } = getToday(applications, [recent, old], NOW).agenda
    expect(getEventIds(passed)).toEqual([old.id, recent.id])
    expect(passed.map(({ status }) => status)).toEqual(['pending', 'overdue'])
  })

  it('should not include events when they are completed or cancelled', () => {
    const timestamp = at(-1).toISOString()
    const events = [-1, 1].flatMap((days) => [
      event(1, 'deadline', allDay(days), { completedAt: timestamp }),
      event(1, 'deadline', allDay(days), { cancelledAt: timestamp })
    ])
    const today = getToday(applications, events, NOW)
    expect(today.agenda.passed).toEqual([])
    expect(getDayCounts(today)).toEqual(Array(AGENDA_DAYS).fill(0))
  })

  it('should list an event under today when it started earlier and is still in progress', () => {
    const assessment = event(1, 'assessment', between(at(-2), at(1)))
    expect(getEventIds(getToday(applications, [assessment], NOW).agenda.days[0].items)).toEqual([
      assessment.id
    ])
  })

  it('should count events of closed applications without listing them as needing action', () => {
    const upcoming = interview(2, 1)
    const today = getToday(
      applications,
      [interview(2, -1), upcoming, event(2, 'follow_up', allDay(1))],
      NOW
    )
    expect(today.agenda.passed).toMatchObject([{ guidance: null }])
    expect(today.agenda.days[1].items).toMatchObject([
      { event: { type: 'follow_up' }, guidance: null },
      { event: upcoming, guidance: { reason: { kind: 'event_outside_stage', event: upcoming } } }
    ])
    expect(today.needsAction).toEqual([])
  })

  it('should report conflicts only when events that are not cancelled overlap', () => {
    const first = interview(1, 1, 14)
    const second = interview(2, 1, 14)
    const cancelled = interview(1, 1, 14, { cancelledAt: at(-1).toISOString() })
    const adjacent = interview(1, 1, 15)
    const { items } = getToday(applications, [first, second, cancelled, adjacent], NOW).agenda
      .days[1]
    expect(items.map(({ conflicts }) => conflicts.map(({ id }) => id))).toEqual([
      [second.id],
      [first.id],
      []
    ])
  })

  it('should skip an event when its application is no longer available', () => {
    expect(getDayCounts(getToday([], [interview(1, 1)], NOW))[1]).toBe(0)
  })

  it('should start on the new day when midnight has passed', () => {
    const deadline = event(1, 'deadline', allDay(0))
    const before = getToday(applications, [deadline], new Date(2026, 11, 28, 23, 59))
    const after = getToday(applications, [deadline], new Date(2026, 11, 29))
    expect(before.agenda.days[0]).toMatchObject({ date: '2026-12-28', items: [{}] })
    expect(before.agenda.passed).toEqual([])
    expect(after.agenda.days[0]).toEqual({ date: '2026-12-29', items: [] })
    expect(after.agenda.passed).toHaveLength(1)
  })

  it.each([
    ['starts', new Date(Date.UTC(2027, 2, 13, 5, 30)), '2027-03-13', '2027-03-19'],
    ['ends', new Date(Date.UTC(2027, 10, 7, 4, 30)), '2027-11-07', '2027-11-13']
  ])(
    'given a zone with daylight saving time, when it %s within the week, then no day is skipped or repeated',
    (_, now, first, last) => {
      vi.stubEnv('TZ', 'America/New_York')
      const dates = getToday([], [], now).agenda.days.map(({ date }) => date)
      expect(new Set(dates).size).toBe(AGENDA_DAYS)
      expect([dates[0], dates[6]]).toEqual([first, last])
    }
  )
})
