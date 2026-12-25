import type { EventDetail } from './events'

export const STAGES = ['saved', 'applied', 'interviewing', 'offer', 'closed'] as const
export type Stage = (typeof STAGES)[number]

export const OUTCOMES = ['accepted', 'declined', 'rejected', 'withdrawn', 'ghosted'] as const
export type Outcome = (typeof OUTCOMES)[number]

export const WORK_MODES = ['onsite', 'hybrid', 'remote'] as const
export type WorkMode = (typeof WORK_MODES)[number]

export type StagePlacement =
  { stage: Exclude<Stage, 'closed'>; outcome?: null } | { stage: 'closed'; outcome: Outcome }

export interface ApplicationSummary {
  id: number
  company: string
  title: string
  stage: Stage
  outcome: Outcome | null
  /** ISO 8601, UTC. */
  stageEnteredAt: string
  /** ISO 8601, UTC. */
  lastActivityAt: string
}

export interface ApplicationFields {
  company: string
  title: string
  url: string
  location: string
  workMode: WorkMode | null
  salary: string
  source: string
  description: string
  notes: string
}

export interface StageChange {
  id: number
  /** `null` marks the creation of the application. */
  fromStage: Stage | null
  toStage: Stage
  outcome: Outcome | null
  /** ISO 8601, UTC. */
  changedAt: string
}

export interface ApplicationDetail extends ApplicationSummary, ApplicationFields {
  createdAt: string
  updatedAt: string
  /** Oldest first. */
  stageChanges: StageChange[]
  events: EventDetail[]
}

export type CreateApplicationInput = StagePlacement & {
  company: string
  title: string
  url?: string
  /** Local calendar date, `YYYY-MM-DD`. */
  lastContactDate?: string
}

export type UpdateApplicationInput = Partial<ApplicationFields>

export type MoveApplicationInput = StagePlacement & {
  id: number
  /** Zero-based position in the target stage; defaults to the top. */
  index?: number
  /** Open events to cancel together with closing the application; undoing does not restore them. */
  cancelEventIds?: number[]
}

export interface MoveApplicationResult {
  /** Pass to undo the move; `null` when only the order within a stage changed. */
  stageChangeId: number | null
}

export function isHttpUrl(value: string): boolean {
  return URL.canParse(value) && ['http:', 'https:'].includes(new URL(value).protocol)
}
