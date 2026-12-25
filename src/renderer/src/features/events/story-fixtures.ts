import type { EventDetail, EventSchedule, EventSummary } from '@shared/events'

/** A Thursday. */
export const STORY_NOW = new Date(2026, 11, 24, 10)
export const STORY_TODAY = '2026-12-24'

type LocalTime = [month: number, day: number, hour: number, minute?: number]

function toIso([month, day, hour, minute = 0]: LocalTime): string {
  return new Date(2026, month - 1, day, hour, minute).toISOString()
}

export function between(start: LocalTime, end: LocalTime): EventSchedule {
  return {
    isAllDay: false,
    startsAt: toIso(start),
    endsAt: toIso(end),
    timeZone: 'Asia/Taipei'
  }
}

export function at(time: LocalTime): EventSchedule {
  return { isAllDay: false, startsAt: toIso(time), endsAt: null, timeZone: 'Asia/Taipei' }
}

export function allDay(date: string): EventSchedule {
  return { isAllDay: true, startsAt: date, endsAt: null, timeZone: null }
}

export function buildEvent(overrides: Partial<EventSummary> = {}): EventSummary {
  const type = overrides.type ?? 'interview'
  return {
    id: 1,
    applicationId: 1,
    company: 'XX科技',
    applicationTitle: '前端工程師',
    type,
    title: '',
    schedule: between([12, 25, 14], [12, 25, 15]),
    completedAt: null,
    cancelledAt: null,
    round: type === 'interview' ? 1 : null,
    result: null,
    format: null,
    location: type === 'interview' ? '' : null,
    ...overrides
  }
}

const TIMESTAMP = toIso([12, 22, 18])

export function buildEventDetail(overrides: Partial<EventDetail> = {}): EventDetail {
  const { interview, ...fields } = overrides
  const summary = buildEvent({
    ...(interview && { format: interview.format, location: interview.location }),
    ...fields
  })
  return {
    ...summary,
    interview:
      summary.round === null
        ? null
        : {
            round: summary.round,
            format: summary.format,
            location: summary.location ?? '',
            interviewers: '',
            preparationNotes: '',
            review: ''
          },
    ...overrides
  }
}

/** Every event of one application, with the second interview still to come. */
export const APPLICATION_EVENTS: EventDetail[] = [
  buildEventDetail({
    id: 11,
    title: '人資面',
    schedule: between([12, 15, 10], [12, 15, 10, 30]),
    completedAt: toIso([12, 15, 11]),
    result: 'passed',
    interview: {
      round: 1,
      format: 'phone',
      location: '',
      interviewers: '人資 小安',
      preparationNotes: '確認薪資範圍與遠端天數。',
      review: '聊了離職原因和期望薪資，對方說兩週內安排技術面。'
    }
  }),
  buildEventDetail({
    id: 12,
    type: 'assessment',
    title: '線上測驗',
    schedule: between([12, 18, 20], [12, 18, 21, 30]),
    completedAt: toIso([12, 18, 21, 40])
  }),
  buildEventDetail({
    id: 13,
    title: '主管面',
    round: 2,
    schedule: between([12, 25, 14], [12, 25, 15]),
    interview: {
      round: 2,
      format: 'video',
      location: 'https://meet.example.com/abc',
      interviewers: '前端主管 小林、資深工程師 小陳',
      preparationNotes: '準備設計系統的案例，並複習效能調校。',
      review: ''
    }
  }),
  buildEventDetail({
    id: 14,
    type: 'follow_up',
    title: '寄感謝信',
    schedule: allDay('2026-12-26')
  }),
  buildEventDetail({
    id: 15,
    type: 'deadline',
    title: '補交作品集',
    schedule: allDay('2026-12-17'),
    cancelledAt: toIso([12, 16, 9])
  })
]

export const CALENDAR_EVENTS: EventSummary[] = [
  buildEvent({
    id: 1,
    company: '晴空軟體',
    schedule: between([12, 21, 10], [12, 21, 11]),
    completedAt: TIMESTAMP,
    result: 'waiting'
  }),
  buildEvent({
    id: 2,
    company: '海島設計',
    type: 'deadline',
    title: '投遞截止',
    schedule: allDay('2026-12-22')
  }),
  buildEvent({
    id: 3,
    company: '山丘數據',
    title: '技術面',
    schedule: between([12, 22, 14], [12, 22, 15, 30])
  }),
  buildEvent({
    id: 4,
    company: '晨光電商',
    schedule: between([12, 23, 11], [12, 23, 12]),
    cancelledAt: TIMESTAMP
  }),
  buildEvent({
    id: 5,
    company: 'XX科技',
    title: '主管面',
    round: 2,
    schedule: between([12, 24, 14], [12, 24, 15])
  }),
  buildEvent({
    id: 6,
    company: '遠山資訊',
    type: 'assessment',
    title: '線上測驗',
    schedule: between([12, 24, 14, 30], [12, 24, 15, 30])
  }),
  buildEvent({
    id: 7,
    company: '海島設計',
    type: 'follow_up',
    title: '詢問進度',
    schedule: at([12, 24, 17])
  }),
  buildEvent({
    id: 8,
    company: '小島遊戲',
    type: 'deadline',
    title: '回覆 Offer',
    schedule: allDay('2026-12-25')
  }),
  buildEvent({
    id: 9,
    company: '晴空軟體',
    round: 2,
    schedule: between([12, 29, 10], [12, 29, 11])
  })
]
