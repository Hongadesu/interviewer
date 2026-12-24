import { describe, expect, it } from 'vitest'
import type { EventSchedule } from '@shared/events'
import { formatRelativeStart, formatSchedule } from './event-time'

function timed(start: Date, end: Date | null = null): EventSchedule {
  return {
    isAllDay: false,
    startsAt: start.toISOString(),
    endsAt: end && end.toISOString(),
    timeZone: 'Asia/Taipei'
  }
}

function allDay(startsAt: string): EventSchedule {
  return { isAllDay: true, startsAt, endsAt: null, timeZone: null }
}

describe('formatSchedule', () => {
  const start = new Date(2026, 11, 24, 14)

  it.each<[string, EventSchedule, string]>([
    [
      'has an end',
      timed(start, new Date(2026, 11, 24, 15, 30)),
      '2026年12月24日（週四）14:00–15:30'
    ],
    [
      'ends on the next day',
      timed(start, new Date(2026, 11, 25, 1)),
      '2026年12月24日（週四）14:00–隔天 01:00'
    ],
    [
      'ends days later',
      timed(start, new Date(2026, 11, 27, 9)),
      '2026年12月24日（週四）14:00–2026年12月27日（週日）09:00'
    ],
    ['is a point in time', timed(start), '2026年12月24日（週四）14:00'],
    ['is all-day', allDay('2026-12-24'), '2026年12月24日（週四）全天']
  ])('given a schedule, when it %s, then it is described in full', (_, schedule, text) => {
    expect(formatSchedule(schedule)).toBe(text)
  })
})

describe('formatRelativeStart', () => {
  const now = new Date(2026, 11, 31, 23, 30)

  it.each<[string, EventSchedule, string]>([
    ['today', timed(new Date(2026, 11, 31, 23, 45)), '今天 23:45'],
    ['tomorrow', timed(new Date(2027, 0, 1, 0, 15)), '明天 00:15'],
    ['later', timed(new Date(2027, 0, 5, 14)), '1/5（週二） 14:00'],
    ['all day tomorrow', allDay('2027-01-01'), '明天']
  ])('given an event, when it starts %s, then it is described briefly', (_, schedule, text) => {
    expect(formatRelativeStart(schedule, now)).toBe(text)
  })
})
