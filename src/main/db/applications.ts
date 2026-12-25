import {
  isHttpUrl,
  type ApplicationDetail,
  type ApplicationFields,
  type ApplicationSummary,
  type CreateApplicationInput,
  type MoveApplicationInput,
  type MoveApplicationResult,
  type Outcome,
  type Stage,
  type StageChange,
  type UpdateApplicationInput
} from '@shared/applications'
import { isLocalDate, toLocalDate } from '@shared/local-date'

import { AppError } from '../app-error'
import type { Db } from '.'
import { createEventReader } from './event-reader'

const SUMMARY_COLUMNS = `
  id, company, title, stage, outcome, last_activity_at AS lastActivityAt,
  (SELECT changed_at FROM stage_changes
   WHERE application_id = applications.id ORDER BY id DESC LIMIT 1) AS stageEnteredAt`

const DETAIL_COLUMNS = `${SUMMARY_COLUMNS},
  url, location, work_mode AS workMode, salary, source, description, notes,
  created_at AS createdAt, updated_at AS updatedAt`

interface PlacementRow {
  stage: Stage
  outcome: Outcome | null
  position: number
  lastActivityAt: string
}

interface UndoSnapshot extends PlacementRow {
  stageChangeId: number
  movedAt: string
}

export interface ApplicationsRepository {
  list: () => ApplicationSummary[]
  get: (id: number) => ApplicationDetail | undefined
  create: (input: CreateApplicationInput) => ApplicationDetail
  update: (id: number, input: UpdateApplicationInput) => ApplicationDetail
  move: (input: MoveApplicationInput) => MoveApplicationResult
  /** Reverts the latest stage change of an application, within the current session only. */
  undoMove: (applicationId: number, stageChangeId: number) => void
  remove: (id: number) => void
  /** Makes earlier moves impossible to undo, for when the data has been replaced. */
  forgetMoves: () => void
}

export function createApplicationsRepository(
  db: Db,
  now: () => Date = () => new Date()
): ApplicationsRepository {
  const events = createEventReader(db)
  const undoSnapshots = new Map<number, UndoSnapshot>()

  const selectAll = db.prepare<[], ApplicationSummary>(
    `SELECT ${SUMMARY_COLUMNS} FROM applications ORDER BY stage, position`
  )
  const selectDetail = db.prepare<[number], Omit<ApplicationDetail, 'stageChanges' | 'events'>>(
    `SELECT ${DETAIL_COLUMNS} FROM applications WHERE id = ?`
  )
  const selectStageChanges = db.prepare<[number], StageChange>(
    `SELECT id, from_stage AS fromStage, to_stage AS toStage, outcome, changed_at AS changedAt
     FROM stage_changes WHERE application_id = ? ORDER BY id`
  )
  const selectPlacement = db.prepare<[number], PlacementRow>(
    `SELECT stage, outcome, position, last_activity_at AS lastActivityAt
     FROM applications WHERE id = ?`
  )
  const selectStageIds = db
    .prepare<[Stage], number>('SELECT id FROM applications WHERE stage = ? ORDER BY position')
    .pluck()
  const insertApplication = db
    .prepare<
      {
        company: string
        title: string
        url: string
        stage: Stage
        outcome: Outcome | null
        activityAt: string
        createdAt: string
      },
      number
    >(
      `INSERT INTO applications
         (company, title, url, stage, outcome, position, last_activity_at, created_at, updated_at)
       VALUES (@company, @title, @url, @stage, @outcome, 0, @activityAt, @createdAt, @createdAt)
       RETURNING id`
    )
    .pluck()
  const updateFields = db.prepare<ApplicationFields & { id: number; updatedAt: string }>(
    `UPDATE applications SET
       company = @company, title = @title, url = @url, location = @location,
       work_mode = @workMode, salary = @salary, source = @source,
       description = @description, notes = @notes, updated_at = @updatedAt
     WHERE id = @id`
  )
  const updatePlacement = db.prepare<[Stage, Outcome | null, string, number]>(
    'UPDATE applications SET stage = ?, outcome = ?, last_activity_at = ? WHERE id = ?'
  )
  const updatePosition = db.prepare<[number, number]>(
    'UPDATE applications SET position = ? WHERE id = ?'
  )
  const insertStageChange = db
    .prepare<[number, Stage | null, Stage, Outcome | null, string], number>(
      `INSERT INTO stage_changes (application_id, from_stage, to_stage, outcome, changed_at)
       VALUES (?, ?, ?, ?, ?) RETURNING id`
    )
    .pluck()
  const cancelOpenEvent = db.prepare<{ id: number; applicationId: number; cancelledAt: string }>(
    `UPDATE events SET cancelled_at = @cancelledAt, updated_at = @cancelledAt
     WHERE id = @id AND application_id = @applicationId
       AND completed_at IS NULL AND cancelled_at IS NULL`
  )
  const deleteStageChange = db.prepare<[number]>('DELETE FROM stage_changes WHERE id = ?')
  const deleteApplication = db.prepare<[number]>('DELETE FROM applications WHERE id = ?')

  function get(id: number): ApplicationDetail | undefined {
    const row = selectDetail.get(id)
    return (
      row && {
        ...row,
        stageChanges: selectStageChanges.all(id),
        events: events.listByApplication(id)
      }
    )
  }

  function requireDetail(id: number): ApplicationDetail {
    return get(id) ?? throwNotFound()
  }

  function requirePlacement(id: number): PlacementRow {
    return selectPlacement.get(id) ?? throwNotFound()
  }

  function closeGaps(stage: Stage): void {
    selectStageIds.all(stage).forEach((id, position) => updatePosition.run(position, id))
  }

  function positionWithinStage(id: number, stage: Stage, index: number): void {
    const ids = selectStageIds.all(stage).filter((other) => other !== id)
    ids.splice(Math.max(0, index), 0, id)
    ids.forEach((other, position) => updatePosition.run(position, other))
  }

  const create = db.transaction((input: CreateApplicationInput) => {
    const createdAt = now()
    const activityAt = input.lastContactDate
      ? contactDateToTimestamp(input.lastContactDate, createdAt)
      : createdAt.toISOString()
    const outcome = input.outcome ?? null

    const id = insertApplication.get({
      company: requireText(input.company, '公司'),
      title: requireText(input.title, '職稱'),
      url: normalizeUrl(input.url ?? ''),
      stage: input.stage,
      outcome,
      activityAt,
      createdAt: createdAt.toISOString()
    })!
    positionWithinStage(id, input.stage, 0)
    insertStageChange.get(id, null, input.stage, outcome, activityAt)
    return requireDetail(id)
  })

  const update = db.transaction((id: number, input: UpdateApplicationInput) => {
    const provided = Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== undefined)
    )
    const merged = { ...requireDetail(id), ...provided }

    updateFields.run({
      id,
      company: requireText(merged.company, '公司'),
      title: requireText(merged.title, '職稱'),
      url: normalizeUrl(merged.url),
      location: merged.location,
      workMode: merged.workMode,
      salary: merged.salary,
      source: merged.source,
      description: merged.description,
      notes: merged.notes,
      updatedAt: now().toISOString()
    })
    return requireDetail(id)
  })

  const move = db.transaction((input: MoveApplicationInput): UndoSnapshot | null => {
    const { id, stage, index = 0, cancelEventIds = [] } = input
    const outcome = input.outcome ?? null
    const previous = requirePlacement(id)
    if (cancelEventIds.length > 0 && (stage !== 'closed' || previous.stage === stage)) {
      throw new AppError('只有結束應徵時可以一併取消行程')
    }

    if (previous.stage === stage) {
      if (previous.outcome !== outcome) throw new AppError('無法在同一階段內變更結果')
      positionWithinStage(id, stage, index)
      return null
    }

    const changedAt = now().toISOString()
    updatePlacement.run(stage, outcome, changedAt, id)
    positionWithinStage(id, stage, index)
    closeGaps(previous.stage)
    const stageChangeId = insertStageChange.get(id, previous.stage, stage, outcome, changedAt)!
    for (const eventId of cancelEventIds) {
      const { changes } = cancelOpenEvent.run({
        id: eventId,
        applicationId: id,
        cancelledAt: changedAt
      })
      if (changes === 0) throw new AppError('要取消的行程已變更，請重新確認')
    }
    return { ...previous, stageChangeId, movedAt: changedAt }
  })

  const undoMove = db.transaction((id: number, snapshot: UndoSnapshot) => {
    const current = requirePlacement(id)
    const hasLaterActivity = current.lastActivityAt !== snapshot.movedAt
    const lastActivityAt = hasLaterActivity ? current.lastActivityAt : snapshot.lastActivityAt
    updatePlacement.run(snapshot.stage, snapshot.outcome, lastActivityAt, id)
    positionWithinStage(id, snapshot.stage, snapshot.position)
    closeGaps(current.stage)
    deleteStageChange.run(snapshot.stageChangeId)
  })

  const remove = db.transaction((id: number) => {
    const { stage } = requirePlacement(id)
    deleteApplication.run(id)
    closeGaps(stage)
  })

  return {
    list: () => selectAll.all(),
    get,
    create,
    update,
    move: (input) => {
      const snapshot = move(input)
      if (snapshot) undoSnapshots.set(input.id, snapshot)
      return { stageChangeId: snapshot?.stageChangeId ?? null }
    },
    undoMove: (applicationId, stageChangeId) => {
      const snapshot = undoSnapshots.get(applicationId)
      if (snapshot?.stageChangeId !== stageChangeId) throw new AppError('這次移動已無法復原')
      undoMove(applicationId, snapshot)
      undoSnapshots.delete(applicationId)
    },
    remove: (id) => {
      remove(id)
      undoSnapshots.delete(id)
    },
    forgetMoves: () => undoSnapshots.clear()
  }
}

function throwNotFound(): never {
  throw new AppError('找不到這筆應徵')
}

function requireText(value: string, label: string): string {
  const trimmed = value.trim()
  if (!trimmed) throw new AppError(`${label}不可為空`)
  return trimmed
}

function normalizeUrl(value: string): string {
  const trimmed = value.trim()
  if (trimmed && !isHttpUrl(trimmed)) throw new AppError('連結必須以 http 或 https 開頭')
  return trimmed
}

function contactDateToTimestamp(date: string, current: Date): string {
  if (!isLocalDate(date)) throw new AppError('最後聯絡日期格式不正確')
  // Noon keeps the calendar date stable across small time zone changes.
  const timestamp = new Date(`${date}T12:00:00`)

  const today = toLocalDate(current)
  if (date > today) throw new AppError('最後聯絡日期不可晚於今天')
  return (date === today ? current : timestamp).toISOString()
}
