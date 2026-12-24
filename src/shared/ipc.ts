import type {
  ApplicationDetail,
  ApplicationSummary,
  CreateApplicationInput,
  MoveApplicationInput,
  MoveApplicationResult,
  UpdateApplicationInput
} from './applications'
import type {
  CreateEventInput,
  EventDetail,
  EventSummary,
  RecordResultInput,
  UpdateEventInput
} from './events'

export interface AppApi {
  applications: {
    list: () => Promise<ApplicationSummary[]>
    get: (id: number) => Promise<ApplicationDetail>
    create: (input: CreateApplicationInput) => Promise<ApplicationDetail>
    update: (id: number, input: UpdateApplicationInput) => Promise<ApplicationDetail>
    move: (input: MoveApplicationInput) => Promise<MoveApplicationResult>
    undoMove: (applicationId: number, stageChangeId: number) => Promise<void>
    remove: (id: number) => Promise<void>
  }
  events: {
    list: () => Promise<EventSummary[]>
    create: (input: CreateEventInput) => Promise<EventDetail>
    update: (id: number, input: UpdateEventInput) => Promise<EventDetail>
    recordResult: (id: number, input: RecordResultInput) => Promise<EventDetail>
    complete: (id: number) => Promise<EventDetail>
    cancel: (id: number) => Promise<EventDetail>
    reopen: (id: number) => Promise<EventDetail>
    remove: (id: number) => Promise<void>
  }
}

export const IPC = {
  applicationsList: 'applications:list',
  applicationsGet: 'applications:get',
  applicationsCreate: 'applications:create',
  applicationsUpdate: 'applications:update',
  applicationsMove: 'applications:move',
  applicationsUndoMove: 'applications:undo-move',
  applicationsRemove: 'applications:remove',
  eventsList: 'events:list',
  eventsCreate: 'events:create',
  eventsUpdate: 'events:update',
  eventsRecordResult: 'events:record-result',
  eventsComplete: 'events:complete',
  eventsCancel: 'events:cancel',
  eventsReopen: 'events:reopen',
  eventsRemove: 'events:remove'
} as const

export type IpcChannel = (typeof IPC)[keyof typeof IPC]

/** Errors travel as data because Electron prefixes the message of rejected handlers. */
export type IpcResult<T> = { ok: true; data: T } | { ok: false; message: string }
