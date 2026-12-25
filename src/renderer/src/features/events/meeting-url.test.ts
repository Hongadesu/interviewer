import { describe, expect, it } from 'vitest'
import type { InterviewFormat } from '@shared/events'
import { getMeetingUrl } from './meeting-url'

const URL = 'https://meet.example.com/abc'

describe('getMeetingUrl', () => {
  it.each<[InterviewFormat | null]>([['video'], [null]])(
    'should return the link when the format is %s',
    (format) => {
      expect(getMeetingUrl({ format, location: URL })).toBe(URL)
    }
  )

  it.each<[string, InterviewFormat | null, string | null]>([
    ['the interview is on site', 'onsite', URL],
    ['the interview is by phone', 'phone', URL],
    ['the location is not a link', 'video', 'Room 3'],
    ['the location is empty', 'video', ''],
    ['the event is not an interview', null, null]
  ])('should not return a link when %s', (_, format, location) => {
    expect(getMeetingUrl({ format, location })).toBeNull()
  })
})
