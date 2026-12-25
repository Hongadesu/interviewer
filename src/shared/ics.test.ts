import { describe, expect, it } from 'vitest'
import type { EventSchedule } from './events'
import { buildIcs, type IcsEvent } from './ics'

const EXPORTED_AT = new Date('2026-12-25T03:04:05.678Z')

const TIMED: EventSchedule = {
  isAllDay: false,
  startsAt: '2026-12-29T06:00:00.000Z',
  endsAt: '2026-12-29T07:00:00.000Z',
  timeZone: 'Asia/Taipei'
}

function allDay(startsAt: string): EventSchedule {
  return { isAllDay: true, startsAt, endsAt: null, timeZone: null }
}

function build(overrides: Partial<IcsEvent> = {}): IcsEvent {
  return {
    id: 7,
    applicationId: 1,
    company: 'Acme',
    applicationTitle: 'Engineer',
    type: 'interview',
    title: '',
    schedule: TIMED,
    completedAt: null,
    cancelledAt: null,
    round: 2,
    result: null,
    format: null,
    location: '',
    createdAt: '2026-12-20T00:00:00.000Z',
    applicationUrl: '',
    ...overrides
  }
}

function buildOther(
  type: 'assessment' | 'deadline' | 'follow_up',
  schedule: EventSchedule
): IcsEvent {
  return build({ type, schedule, round: null, location: null })
}

function unfold(ics: string): string[] {
  return ics.replaceAll('\r\n ', '').split('\r\n')
}

function exportLines(event: IcsEvent, exportedAt = EXPORTED_AT): string[] {
  return unfold(buildIcs([event], exportedAt))
}

function valuesOf(lines: string[], name: string): string[] {
  return lines
    .filter((line) => line.startsWith(`${name}:`))
    .map((line) => line.slice(name.length + 1))
}

describe('document structure', () => {
  it('given an interview, when it is exported, then a complete calendar document is produced', () => {
    const ics = buildIcs([build()], EXPORTED_AT)

    expect(ics).toBe(
      [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Interviewer//Interviewer//ZH-TW',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        'UID:event-7-1797724800000@interviewer',
        'DTSTAMP:20261225T030405Z',
        'SEQUENCE:29969464',
        'DTSTART:20261229T060000Z',
        'DTEND:20261229T070000Z',
        'SUMMARY:Acme · 第 2 輪面試',
        'DESCRIPTION:職稱：Engineer\\n類型：面試',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'DESCRIPTION:Acme · 第 2 輪面試',
        'TRIGGER:-P1D',
        'END:VALARM',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'DESCRIPTION:Acme · 第 2 輪面試',
        'TRIGGER:-PT30M',
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR',
        ''
      ].join('\r\n')
    )
  })

  it('given several events, when they are exported, then each has its own entry in the given order', () => {
    const lines = unfold(buildIcs([build({ id: 2 }), build({ id: 1 })], EXPORTED_AT))

    expect(valuesOf(lines, 'UID').map((uid) => uid.split('-')[1])).toEqual(['2', '1'])
    expect(lines.filter((line) => line === 'END:VEVENT')).toHaveLength(2)
  })
})

describe('schedule', () => {
  it('given an assessment that crosses midnight, when it is exported, then the end falls on the next day', () => {
    const lines = exportLines(
      buildOther('assessment', {
        ...TIMED,
        startsAt: '2026-12-31T23:30:00.000Z',
        endsAt: '2027-01-01T00:30:00.000Z'
      })
    )

    expect(lines).toContain('DTSTART:20261231T233000Z')
    expect(lines).toContain('DTEND:20270101T003000Z')
    expect(lines).toContain('SUMMARY:Acme · 測驗')
  })

  it('should not include an end when a timed deadline has none', () => {
    const lines = exportLines(buildOther('deadline', { ...TIMED, endsAt: null }))

    expect(lines).toContain('DTSTART:20261229T060000Z')
    expect(lines.some((line) => line.startsWith('DTEND'))).toBe(false)
    expect(lines).toContain('SUMMARY:Acme · 期限')
  })

  it.each([
    ['2026-12-31', '20261231', '20270101'],
    ['2028-02-28', '20280228', '20280229']
  ])(
    'given an all-day follow-up on %s, when it is exported, then only calendar dates are written',
    (date, start, end) => {
      const lines = exportLines(buildOther('follow_up', allDay(date)))

      expect(lines).toContain(`DTSTART;VALUE=DATE:${start}`)
      expect(lines).toContain(`DTEND;VALUE=DATE:${end}`)
      expect(lines).toContain('SUMMARY:Acme · 追蹤')
    }
  )
})

describe('reminders', () => {
  it.each(['interview', 'assessment', 'deadline', 'follow_up'] as const)(
    'given a timed %s, when it is exported, then it reminds one day and 30 minutes before',
    (type) => {
      expect(valuesOf(exportLines(build({ type })), 'TRIGGER')).toEqual(['-P1D', '-PT30M'])
    }
  )

  it.each(['deadline', 'follow_up'] as const)(
    'given an all-day %s, when it is exported, then it reminds at 09:00 on the day',
    (type) => {
      const lines = exportLines(buildOther(type, allDay('2026-12-29')))

      expect(valuesOf(lines, 'TRIGGER')).toEqual(['PT9H'])
    }
  )
})

describe('details', () => {
  it('given an online interview, when it is exported, then the meeting link is in the location and the description', () => {
    const lines = exportLines(
      build({
        title: '主管面',
        format: 'video',
        location: 'https://meet.example.com/abc',
        applicationUrl: 'https://jobs.example.com/1'
      })
    )

    expect(lines).toContain('SUMMARY:Acme · 第 2 輪 · 主管面')
    expect(lines).toContain('LOCATION:https://meet.example.com/abc')
    expect(valuesOf(lines, 'DESCRIPTION')[0]).toBe(
      '職稱：Engineer\\n類型：面試\\n會議連結：https://meet.example.com/abc\\n職缺連結：https://jobs.example.com/1'
    )
  })

  it('should not repeat the location in the description when it is an address', () => {
    const lines = exportLines(build({ location: '台北市信義區' }))

    expect(lines).toContain('LOCATION:台北市信義區')
    expect(valuesOf(lines, 'DESCRIPTION')[0]).toBe('職稱：Engineer\\n類型：面試')
  })

  it('should not include notes, reviews or interviewers when the event carries them', () => {
    const detail = {
      ...build(),
      interview: {
        round: 2,
        format: null,
        location: '',
        interviewers: 'Secret interviewer',
        preparationNotes: 'Secret notes',
        review: 'Secret review'
      }
    }

    expect(buildIcs([detail], EXPORTED_AT)).not.toContain('Secret')
  })
})

describe('text encoding', () => {
  it('should escape special characters when they appear in text', () => {
    const lines = exportLines(build({ company: 'A,B;C\\D', location: 'Floor 1\r\nRoom 2\u0007' }))

    expect(lines).toContain('SUMMARY:A\\,B\\;C\\\\D · 第 2 輪面試')
    expect(lines).toContain('LOCATION:Floor 1\\nRoom 2')
  })

  it('should not let text add properties when it contains line breaks', () => {
    const lines = exportLines(build({ company: 'Acme\r\nATTENDEE:mailto:a@example.com' }))

    expect(lines.some((line) => line.startsWith('ATTENDEE'))).toBe(false)
  })

  it.each(['很長的公司名稱', '🚀', 'a很🚀'])(
    'given a long name of repeated "%s", when it is exported, then lines stay within 75 bytes without splitting characters',
    (text) => {
      const company = text.repeat(60)
      const ics = buildIcs([build({ company })], EXPORTED_AT)
      const lines = ics.split('\r\n')

      expect(Math.max(...lines.map((line) => Buffer.byteLength(line)))).toBeLessThanOrEqual(75)
      expect(lines.every((line) => line.isWellFormed())).toBe(true)
      expect(unfold(ics)).toContain(`SUMMARY:${company} · 第 2 輪面試`)
    }
  )
})

describe('identity', () => {
  it('given an exported event, when it is rescheduled and exported again, then the id is kept and the revision increases', () => {
    const before = exportLines(build())
    const after = exportLines(
      build({
        schedule: {
          ...TIMED,
          startsAt: '2026-12-30T06:00:00.000Z',
          endsAt: '2026-12-30T07:00:00.000Z'
        }
      }),
      new Date('2026-12-25T03:10:00.000Z')
    )

    expect(valuesOf(after, 'UID')).toEqual(valuesOf(before, 'UID'))
    expect(Number(valuesOf(after, 'SEQUENCE')[0])).toBeGreaterThan(
      Number(valuesOf(before, 'SEQUENCE')[0])
    )
  })

  it('given two events that share an id, when they were created at different times, then their exported ids differ', () => {
    const [first] = valuesOf(exportLines(build()), 'UID')
    const [second] = valuesOf(exportLines(build({ createdAt: '2026-12-21T00:00:00.000Z' })), 'UID')

    expect(first).not.toBe(second)
  })
})
