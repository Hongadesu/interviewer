import type {
  EventDetail,
  EventSchedule,
  EventSummary,
  EventType,
  InterviewFormat,
  InterviewResult
} from '@shared/events'
import type { IcsEvent } from '@shared/ics'
import type { Db } from '.'

const SUMMARY_COLUMNS = `
  events.id, events.application_id AS applicationId,
  applications.company, applications.title AS applicationTitle,
  events.type, events.title, events.is_all_day AS isAllDay,
  events.starts_at AS startsAt, events.ends_at AS endsAt, events.time_zone AS timeZone,
  events.completed_at AS completedAt, events.cancelled_at AS cancelledAt,
  interviews.round, interviews.result, interviews.format, interviews.location`

const DETAIL_COLUMNS = `${SUMMARY_COLUMNS},
  interviews.interviewers, interviews.preparation_notes AS preparationNotes, interviews.review`

const SOURCE = `
  events
  JOIN applications ON applications.id = events.application_id
  LEFT JOIN interviews ON interviews.event_id = events.id`

interface SummaryRow {
  id: number
  applicationId: number
  company: string
  applicationTitle: string
  type: EventType
  title: string
  isAllDay: 0 | 1
  startsAt: string
  endsAt: string | null
  timeZone: string | null
  completedAt: string | null
  cancelledAt: string | null
  round: number | null
  result: InterviewResult | null
  format: InterviewFormat | null
  location: string | null
}

interface ExportRow extends SummaryRow {
  createdAt: string
  applicationUrl: string
}

interface DetailRow extends SummaryRow {
  interviewers: string
  preparationNotes: string
  review: string
}

export interface EventReader {
  list: () => EventSummary[]
  listByApplication: (applicationId: number) => EventDetail[]
  get: (id: number) => EventDetail | undefined
  /** Skips ids that do not exist. */
  listForExport: (ids: number[]) => IcsEvent[]
}

export function createEventReader(db: Db): EventReader {
  const selectAll = db.prepare<[], SummaryRow>(
    `SELECT ${SUMMARY_COLUMNS} FROM ${SOURCE} ORDER BY events.starts_at, events.id`
  )
  const selectByApplication = db.prepare<[number], DetailRow>(
    `SELECT ${DETAIL_COLUMNS} FROM ${SOURCE}
     WHERE events.application_id = ? ORDER BY events.starts_at, events.id`
  )
  const selectOne = db.prepare<[number], DetailRow>(
    `SELECT ${DETAIL_COLUMNS} FROM ${SOURCE} WHERE events.id = ?`
  )
  const selectForExport = db.prepare<[string], ExportRow>(
    `SELECT ${SUMMARY_COLUMNS}, events.created_at AS createdAt, applications.url AS applicationUrl
     FROM ${SOURCE} WHERE events.id IN (SELECT value FROM json_each(?))
     ORDER BY events.starts_at, events.id`
  )

  return {
    list: () => selectAll.all().map(toSummary),
    listByApplication: (applicationId) => selectByApplication.all(applicationId).map(toDetail),
    get: (id) => {
      const row = selectOne.get(id)
      return row && toDetail(row)
    },
    listForExport: (ids) =>
      selectForExport.all(JSON.stringify(ids)).map(({ createdAt, applicationUrl, ...row }) => ({
        ...toSummary(row),
        createdAt,
        applicationUrl
      }))
  }
}

function toSummary({ isAllDay, startsAt, endsAt, timeZone, ...row }: SummaryRow): EventSummary {
  // The table constraints guarantee these combinations.
  const schedule = { isAllDay: isAllDay === 1, startsAt, endsAt, timeZone } as EventSchedule
  return { ...row, schedule }
}

function toDetail(row: DetailRow): EventDetail {
  const { interviewers, preparationNotes, review, ...summary } = row
  const { round, format, location } = summary
  return {
    ...toSummary(summary),
    interview:
      round === null || location === null
        ? null
        : { round, format, location, interviewers, preparationNotes, review }
  }
}
