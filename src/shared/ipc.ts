import type {
  ApplicationDetail,
  ApplicationSummary,
  CreateApplicationInput,
  MoveApplicationInput,
  MoveApplicationResult,
  UpdateApplicationInput
} from './applications'
import type { RestorePreview } from './backup'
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
    /**
     * Saves the upcoming ones among the given events as an iCalendar file.
     * Resolves to how many were exported, or `null` when the user cancels.
     */
    export: (ids: number[]) => Promise<number | null>
  }
  backup: {
    /** Resolves to whether a file was saved. */
    export: () => Promise<boolean>
    /** Checks a file chosen by the user; resolves to `null` when the user cancels. */
    choose: () => Promise<RestorePreview | null>
    /** Replaces all data with the backup that was chosen last. */
    restore: () => Promise<void>
    /** Whether data replaced by an earlier restore is still available. */
    hasRestorePoint: () => Promise<boolean>
    openRestorePoints: () => Promise<void>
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
  eventsRemove: 'events:remove',
  eventsExport: 'events:export',
  backupExport: 'backup:export',
  backupChoose: 'backup:choose',
  backupRestore: 'backup:restore',
  backupHasRestorePoint: 'backup:has-restore-point',
  backupOpenRestorePoints: 'backup:open-restore-points'
} as const

export type IpcChannel = (typeof IPC)[keyof typeof IPC]

/** Errors travel as data because Electron prefixes the message of rejected handlers. */
export type IpcResult<T> = { ok: true; data: T } | { ok: false; message: string }
