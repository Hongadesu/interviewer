import { describe, expect, it } from 'vitest'
import type { Stage } from './applications'
import type { EventSchedule, EventSummary, EventType, InterviewResult } from './events'
import { getGuidance, type Guidance } from './guidance'
import { toLocalDate } from './local-date'

const NOW = new Date(2026, 11, 24, 12)

function daysFromNow(days: number, hour = 12): Date {
  return new Date(2026, 11, 24 + days, hour)
}

function application(
  stage: Stage,
  { entered = -3, activity = entered }: { entered?: number; activity?: number } = {}
): Parameters<typeof getGuidance>[0] {
  return {
    stage,
    stageEnteredAt: daysFromNow(entered).toISOString(),
    lastActivityAt: daysFromNow(activity).toISOString()
  }
}

let nextId = 1

function event(type: EventType, days: number, overrides: Partial<EventSummary> = {}): EventSummary {
  const hasEnd = type === 'interview' || type === 'assessment'
  const schedule: EventSchedule = hasEnd
    ? {
        isAllDay: false,
        startsAt: daysFromNow(days, 14).toISOString(),
        endsAt: daysFromNow(days, 15).toISOString(),
        timeZone: 'Asia/Taipei'
      }
    : { isAllDay: true, startsAt: toLocalDate(daysFromNow(days)), endsAt: null, timeZone: null }

  return {
    id: nextId++,
    applicationId: 1,
    company: 'Acme',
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

function recorded(result: InterviewResult, days = -1): EventSummary {
  return event('interview', days, {
    result,
    completedAt: daysFromNow(days, 16).toISOString()
  })
}

function guide(...args: Parameters<typeof getGuidance>): Guidance {
  const guidance = getGuidance(...args)
  if (!guidance) throw new Error('Expected guidance')
  return guidance
}

const move = (stage: Stage): object => ({ kind: 'move', stage })
const scheduleInterview = { kind: 'create_event', type: 'interview' }
const waitAnotherWeek = { kind: 'create_event', type: 'follow_up', daysFromNow: 7 }
const closeAsGhosted = { kind: 'close', suggestedOutcome: 'ghosted' }

describe('getGuidance', () => {
  it('should not return guidance when a closed application has no misplaced event', () => {
    const cancelledAt = daysFromNow(-1).toISOString()
    const events = [
      event('interview', -1),
      event('deadline', 1),
      event('follow_up', 1),
      event('assessment', 1, { cancelledAt })
    ]
    expect(getGuidance(application('closed'), events, NOW)).toBeNull()
  })

  describe('events outside their stage', () => {
    const otherStages = ['saved', 'applied', 'offer', 'closed'] as const

    it.each(
      otherStages.flatMap((stage) => [
        [stage, 'interview'] as const,
        [stage, 'assessment'] as const
      ])
    )(
      'given the %s stage, when an %s is upcoming, then moving or cancelling is suggested',
      (stage, type) => {
        const misplaced = event(type, 1)
        expect(guide(application(stage), [event('deadline', 0), misplaced], NOW)).toMatchObject({
          reason: { kind: 'event_outside_stage', event: misplaced },
          actions: [move('interviewing'), { kind: 'cancel', eventId: misplaced.id }]
        })
      }
    )

    it.each<[Stage, EventType]>([
      ...otherStages.flatMap((stage): [Stage, EventType][] => [
        [stage, 'deadline'],
        [stage, 'follow_up']
      ]),
      ['interviewing', 'interview'],
      ['interviewing', 'assessment']
    ])('given the %s stage, when a %s is upcoming, then it is not reported', (stage, type) => {
      const guidance = getGuidance(application(stage), [event(type, 1)], NOW)
      expect(guidance?.reason.kind).not.toBe('event_outside_stage')
    })

    it.each<[Stage, Guidance['status']]>([
      ['saved', 'needs_action'],
      ['applied', 'needs_action'],
      ['interviewing', 'scheduled'],
      ['offer', 'needs_action'],
      ['closed', null]
    ])(
      'given the %s stage, when an interview is upcoming, then the status is %s',
      (stage, status) => {
        expect(guide(application(stage), [event('interview', 1)], NOW).status).toBe(status)
      }
    )

    it('should report the earliest event when several are misplaced', () => {
      const earliest = event('assessment', 1)
      const events = [event('interview', 3), earliest]
      expect(guide(application('saved'), events, NOW).reason).toEqual({
        kind: 'event_outside_stage',
        event: earliest
      })
    })

    it('should suggest handling a passed event first when another one is misplaced', () => {
      const events = [event('interview', 1), event('interview', -1)]
      expect(guide(application('saved'), events, NOW).reason.kind).toBe('event_passed')
    })
  })

  describe('status', () => {
    it.each<[string, Stage, EventSummary[], number, Guidance['status']]>([
      ['a passed event in the saved stage', 'saved', [event('deadline', -1)], -3, 'needs_action'],
      [
        'a passed event and a next one',
        'interviewing',
        [event('interview', 1), event('interview', -1)],
        -3,
        'needs_action'
      ],
      ['an overdue offer deadline', 'offer', [event('deadline', -1)], -3, 'needs_action'],
      ['an offer with an upcoming event', 'offer', [event('follow_up', 1)], -3, 'deciding'],
      ['a stale offer', 'offer', [], -30, 'deciding'],
      [
        'a saved application with an upcoming event',
        'saved',
        [event('deadline', 1)],
        -3,
        'scheduled'
      ],
      [
        'a stale application with an upcoming event',
        'applied',
        [event('follow_up', 1)],
        -9,
        'scheduled'
      ],
      ['a stale applied application', 'applied', [], -7, 'stale'],
      ['a stale interviewing application', 'interviewing', [], -7, 'stale'],
      ['a recently applied application', 'applied', [], -6, 'waiting'],
      ['a recent interviewing application', 'interviewing', [], -6, 'waiting'],
      ['a saved application without activity', 'saved', [], -30, 'deciding']
    ])(
      'given %s, when derived, then the first matching rule applies',
      (_, stage, events, entered, status) => {
        expect(guide(application(stage, { entered }), events, NOW).status).toBe(status)
      }
    )

    it('should become stale at local midnight when seven calendar days have passed', () => {
      const applied = {
        stage: 'applied' as const,
        stageEnteredAt: new Date(2026, 11, 17, 23, 59).toISOString(),
        lastActivityAt: new Date(2026, 11, 17, 23, 59).toISOString()
      }
      const before = guide(applied, [], new Date(2026, 11, 23, 23, 59, 59, 999))
      const after = guide(applied, [], new Date(2026, 11, 24))
      expect([before.status, before.daysSinceActivity]).toEqual(['waiting', 6])
      expect([after.status, after.daysSinceActivity]).toEqual(['stale', 7])
    })

    it('should not need action until an interview in progress has ended', () => {
      const events = [event('interview', 0)]
      const interviewing = application('interviewing')
      const during = guide(interviewing, events, new Date(2026, 11, 24, 14, 59, 59, 999))
      const ended = guide(interviewing, events, new Date(2026, 11, 24, 15))
      expect([during.status, during.actions]).toEqual(['scheduled', []])
      expect(ended.status).toBe('needs_action')
    })

    it('should not need action until the day after when the event lasts all day', () => {
      const events = [event('follow_up', 0)]
      const applied = application('applied')
      expect(guide(applied, events, new Date(2026, 11, 24, 23, 59)).status).toBe('scheduled')
      expect(guide(applied, events, new Date(2026, 11, 25)).status).toBe('needs_action')
    })

    it('should ignore an event when it is cancelled', () => {
      const cancelledAt = daysFromNow(-2).toISOString()
      const events = [
        event('interview', -1, { cancelledAt }),
        event('interview', 1, { cancelledAt })
      ]
      const { status, reason } = guide(application('applied'), events, NOW)
      expect([status, reason.kind]).toEqual(['waiting', 'awaiting_reply'])
    })
  })

  describe('passed events', () => {
    it.each<[EventType, string]>([
      ['interview', 'record_result'],
      ['assessment', 'complete'],
      ['deadline', 'complete'],
      ['follow_up', 'complete']
    ])('given a passed %s, when derived, then handling it is suggested', (type, kind) => {
      const passed = event(type, -1)
      const { reason, actions } = guide(application('interviewing'), [passed], NOW)
      expect(reason).toEqual({ kind: 'event_passed', event: passed })
      expect(actions).toEqual([
        { kind, eventId: passed.id },
        { kind: 'reschedule', eventId: passed.id },
        { kind: 'cancel', eventId: passed.id }
      ])
    })

    it('should suggest the earliest event when several have passed', () => {
      const earliest = event('interview', -3)
      const events = [event('deadline', -1), earliest, event('interview', -2)]
      expect(guide(application('applied'), events, NOW).reason).toEqual({
        kind: 'event_passed',
        event: earliest
      })
    })
  })

  describe('saved', () => {
    it.each([
      ['no events', []],
      ['an upcoming deadline', [event('deadline', 1)]],
      ['a failed interview', [recorded('failed')]]
    ])('given %s, when derived, then no stage change is suggested', (_, events) => {
      const saved = application('saved', { entered: -10, activity: -1 })
      expect(guide(saved, events, NOW).actions).toEqual([])
    })
  })

  describe('applied', () => {
    it.each([
      ['a passed interview', recorded('passed')],
      ['an interview awaiting its result', recorded('waiting')]
    ])('given %s, when derived, then moving to interviewing is suggested', (_, interview) => {
      const applied = application('applied', { entered: -3, activity: -1 })
      const { reason, actions } = guide(applied, [interview], NOW)
      expect(reason).toEqual({ kind: 'interview_before_stage', event: interview })
      expect(actions).toEqual([move('interviewing')])
    })

    it('should suggest closing as rejected when the interview failed', () => {
      const applied = application('applied', { entered: -3, activity: -1 })
      expect(guide(applied, [recorded('failed')], NOW).actions).toEqual([
        { kind: 'close', suggestedOutcome: 'rejected' }
      ])
    })

    it('should suggest every destination when nothing has happened for seven days', () => {
      expect(guide(application('applied', { entered: -7 }), [], NOW).actions).toEqual([
        move('interviewing'),
        move('saved'),
        closeAsGhosted,
        waitAnotherWeek
      ])
    })

    it('should not suggest anything when activity is recent', () => {
      expect(guide(application('applied', { entered: -9, activity: -6 }), [], NOW).actions).toEqual(
        []
      )
    })

    it('should not suggest anything when an event other than an interview is upcoming', () => {
      const applied = application('applied', { entered: -9 })
      expect(guide(applied, [event('follow_up', 7)], NOW).actions).toEqual([])
    })

    it('should ignore earlier results when the application has just moved back', () => {
      const applied = application('applied', { entered: 0 })
      expect(guide(applied, [recorded('waiting')], NOW).actions).toEqual([])
    })
  })

  describe('interviewing', () => {
    const recent = application('interviewing', { entered: -20, activity: -1 })
    const stale = application('interviewing', { entered: -20, activity: -7 })

    it('should suggest scheduling an interview when there is none', () => {
      expect(guide(recent, [], NOW)).toMatchObject({
        reason: { kind: 'no_interview' },
        actions: [scheduleInterview]
      })
      expect(guide(stale, [], NOW).actions).toEqual([
        scheduleInterview,
        waitAnotherWeek,
        closeAsGhosted
      ])
    })

    it('should suggest the next round or an offer when the last interview passed', () => {
      expect(guide(recent, [recorded('passed')], NOW).actions).toEqual([
        scheduleInterview,
        move('offer')
      ])
      expect(guide(stale, [recorded('passed', -7)], NOW).actions).toEqual([
        scheduleInterview,
        move('offer'),
        waitAnotherWeek,
        closeAsGhosted
      ])
    })

    it('should suggest updating the result only when it has been awaited for seven days', () => {
      const interview = recorded('waiting', -7)
      expect(guide(recent, [interview], NOW)).toMatchObject({ status: 'waiting', actions: [] })
      expect(guide(stale, [interview], NOW)).toMatchObject({
        status: 'stale',
        actions: [{ kind: 'record_result', eventId: interview.id }, waitAnotherWeek, closeAsGhosted]
      })
    })

    it('should suggest closing as rejected when the last interview failed', () => {
      const events = [recorded('failed', -1), recorded('passed', -5), event('follow_up', 2)]
      expect(guide(recent, events, NOW)).toMatchObject({
        status: 'needs_action',
        actions: [{ kind: 'close', suggestedOutcome: 'rejected' }]
      })
    })

    it.each<InterviewResult>(['passed', 'failed', 'waiting'])(
      'should not suggest anything when another interview follows one that is %s',
      (result) => {
        const events = [recorded(result), event('interview', 1)]
        expect(guide(recent, events, NOW)).toMatchObject({ status: 'scheduled', actions: [] })
      }
    )

    it('should not suggest closing again when a rejected application has just been reopened', () => {
      const reopened = application('interviewing', { entered: 0 })
      expect(guide(reopened, [recorded('failed')], NOW).actions).toEqual([scheduleInterview])
    })

    it('should keep using the result when it was recorded before entering the stage', () => {
      const moved = application('interviewing', { entered: 0 })
      expect(guide(moved, [recorded('waiting')], NOW).reason.kind).toBe('awaiting_result')
      expect(guide(moved, [recorded('passed')], NOW).actions).toContainEqual(move('offer'))
    })
  })

  describe('offer', () => {
    const offer = application('offer', { entered: -3 })

    it('should suggest setting a deadline when there is none', () => {
      expect(guide(offer, [recorded('passed', -5)], NOW)).toMatchObject({
        reason: { kind: 'offer_without_deadline' },
        actions: [{ kind: 'create_event', type: 'deadline' }, { kind: 'close' }]
      })
    })

    it('should report the nearest deadline when several are upcoming', () => {
      const nearest = event('deadline', 2)
      const { status, reason, actions } = guide(offer, [event('deadline', 5), nearest], NOW)
      expect(status).toBe('deciding')
      expect(reason).toEqual({ kind: 'offer_deadline', event: nearest })
      expect(actions).toEqual([{ kind: 'close' }])
    })

    it('should not ask for another deadline when one was completed during the offer', () => {
      const completed = event('deadline', -1, { completedAt: daysFromNow(-1).toISOString() })
      expect(guide(offer, [completed], NOW)).toMatchObject({
        reason: { kind: 'offer_deadline_completed' },
        actions: [{ kind: 'close' }]
      })
    })

    it('should still ask for a deadline when an earlier one was completed before the offer', () => {
      const completed = event('deadline', -9, { completedAt: daysFromNow(-9).toISOString() })
      expect(guide(offer, [completed], NOW).reason.kind).toBe('offer_without_deadline')
    })
  })
})
