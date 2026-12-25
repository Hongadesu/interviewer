import { miniSerializeError, type SerializedError } from '@reduxjs/toolkit'
import { createApi, type BaseQueryFn } from '@reduxjs/toolkit/query/react'
import type {
  ApplicationDetail,
  ApplicationSummary,
  CreateApplicationInput,
  MoveApplicationInput,
  MoveApplicationResult,
  UpdateApplicationInput
} from '@shared/applications'
import type { RestorePreview } from '@shared/backup'
import type {
  CreateEventInput,
  EventDetail,
  EventSummary,
  RecordResultInput,
  UpdateEventInput
} from '@shared/events'
import { applyMove } from '@/features/applications/apply-move'

const ipcBaseQuery: BaseQueryFn<() => Promise<unknown>, unknown, SerializedError> = async (
  call
) => {
  try {
    // RTK Query rejects `undefined` as data.
    return { data: (await call()) ?? null }
  } catch (error) {
    return { error: miniSerializeError(error) }
  }
}

const LIST_TAG = { type: 'Application', id: 'LIST' } as const

/** Identifies an event together with the application whose detail contains it. */
export interface EventKey {
  id: number
  applicationId: number
}

type Tag = 'Event' | { type: 'Application'; id: number | 'LIST' }

// Events also affect the activity time in the list and the timeline in the detail.
function eventTags(applicationId: number): Tag[] {
  return ['Event', LIST_TAG, { type: 'Application', id: applicationId }]
}

export const api = createApi({
  reducerPath: 'api',
  baseQuery: ipcBaseQuery,
  tagTypes: ['Application', 'Event', 'RestorePoint'],
  endpoints: (build) => ({
    getApplications: build.query<ApplicationSummary[], void>({
      query: () => () => window.api.applications.list(),
      providesTags: [LIST_TAG]
    }),
    getApplication: build.query<ApplicationDetail, number>({
      query: (id) => () => window.api.applications.get(id),
      providesTags: (_result, _error, id) => [{ type: 'Application', id }]
    }),
    createApplication: build.mutation<ApplicationDetail, CreateApplicationInput>({
      query: (input) => () => window.api.applications.create(input),
      invalidatesTags: [LIST_TAG]
    }),
    updateApplication: build.mutation<
      ApplicationDetail,
      { id: number; changes: UpdateApplicationInput }
    >({
      query:
        ({ id, changes }) =>
        () =>
          window.api.applications.update(id, changes),
      onQueryStarted: async ({ id }, { dispatch, queryFulfilled }) => {
        try {
          const { data } = await queryFulfilled
          dispatch(api.util.updateQueryData('getApplication', id, () => data))
        } catch {
          // The caller shows the error.
        }
      },
      // Events carry the company and title, and the detail cache is already up to date.
      invalidatesTags: [LIST_TAG, 'Event']
    }),
    moveApplication: build.mutation<MoveApplicationResult, MoveApplicationInput>({
      query: (input) => () => window.api.applications.move(input),
      onQueryStarted: async (input, { dispatch, queryFulfilled }) => {
        const patch = dispatch(
          api.util.updateQueryData('getApplications', undefined, (applications) =>
            applyMove(applications, input, new Date())
          )
        )
        queryFulfilled.catch(patch.undo)
      },
      invalidatesTags: (_result, _error, { id, cancelEventIds = [] }) =>
        cancelEventIds.length > 0 ? eventTags(id) : [LIST_TAG, { type: 'Application', id }]
    }),
    undoMoveApplication: build.mutation<null, { applicationId: number; stageChangeId: number }>({
      query:
        ({ applicationId, stageChangeId }) =>
        () =>
          window.api.applications.undoMove(applicationId, stageChangeId),
      invalidatesTags: (_result, _error, { applicationId }) => [
        LIST_TAG,
        { type: 'Application', id: applicationId }
      ]
    }),
    deleteApplication: build.mutation<null, number>({
      query: (id) => () => window.api.applications.remove(id),
      // Refetching the deleted application itself would fail.
      invalidatesTags: [LIST_TAG, 'Event']
    }),
    getEvents: build.query<EventSummary[], void>({
      query: () => () => window.api.events.list(),
      providesTags: ['Event']
    }),
    createEvent: build.mutation<EventDetail, CreateEventInput>({
      query: (input) => () => window.api.events.create(input),
      invalidatesTags: (event) => (event ? eventTags(event.applicationId) : [])
    }),
    updateEvent: build.mutation<EventDetail, EventKey & { changes: UpdateEventInput }>({
      query:
        ({ id, changes }) =>
        () =>
          window.api.events.update(id, changes),
      onQueryStarted: async ({ id, applicationId, changes }, { dispatch, queryFulfilled }) => {
        const { schedule } = changes
        if (!schedule) return

        const reschedule = (events: EventSummary[]): void => {
          const event = events.find((item) => item.id === id)
          if (event) event.schedule = schedule
        }
        const patches = [
          dispatch(api.util.updateQueryData('getEvents', undefined, reschedule)),
          dispatch(
            api.util.updateQueryData('getApplication', applicationId, ({ events }) =>
              reschedule(events)
            )
          )
        ]
        queryFulfilled.catch(() => patches.forEach((patch) => patch.undo()))
      },
      invalidatesTags: (_result, _error, { applicationId }) => eventTags(applicationId)
    }),
    recordInterviewResult: build.mutation<EventDetail, EventKey & RecordResultInput>({
      query:
        ({ id, result, review }) =>
        () =>
          window.api.events.recordResult(id, { result, review }),
      invalidatesTags: (_result, _error, { applicationId }) => eventTags(applicationId)
    }),
    completeEvent: build.mutation<EventDetail, EventKey>({
      query:
        ({ id }) =>
        () =>
          window.api.events.complete(id),
      invalidatesTags: (_result, _error, { applicationId }) => eventTags(applicationId)
    }),
    cancelEvent: build.mutation<EventDetail, EventKey>({
      query:
        ({ id }) =>
        () =>
          window.api.events.cancel(id),
      invalidatesTags: (_result, _error, { applicationId }) => eventTags(applicationId)
    }),
    reopenEvent: build.mutation<EventDetail, EventKey>({
      query:
        ({ id }) =>
        () =>
          window.api.events.reopen(id),
      invalidatesTags: (_result, _error, { applicationId }) => eventTags(applicationId)
    }),
    deleteEvent: build.mutation<null, EventKey>({
      query:
        ({ id }) =>
        () =>
          window.api.events.remove(id),
      invalidatesTags: (_result, _error, { applicationId }) => eventTags(applicationId)
    }),
    exportEvents: build.mutation<number | null, number[]>({
      query: (ids) => () => window.api.events.export(ids)
    }),
    exportBackup: build.mutation<boolean, void>({
      query: () => () => window.api.backup.export()
    }),
    chooseBackup: build.mutation<RestorePreview | null, void>({
      query: () => () => window.api.backup.choose()
    }),
    restoreBackup: build.mutation<null, void>({
      query: () => () => window.api.backup.restore(),
      invalidatesTags: ['Application', 'Event', 'RestorePoint']
    }),
    hasRestorePoint: build.query<boolean, void>({
      query: () => () => window.api.backup.hasRestorePoint(),
      providesTags: ['RestorePoint']
    }),
    openRestorePoints: build.mutation<null, void>({
      query: () => () => window.api.backup.openRestorePoints()
    })
  })
})

export const {
  useGetApplicationsQuery,
  useGetApplicationQuery,
  useLazyGetApplicationQuery,
  useCreateApplicationMutation,
  useUpdateApplicationMutation,
  useMoveApplicationMutation,
  useUndoMoveApplicationMutation,
  useDeleteApplicationMutation,
  useGetEventsQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
  useRecordInterviewResultMutation,
  useCompleteEventMutation,
  useCancelEventMutation,
  useReopenEventMutation,
  useDeleteEventMutation,
  useExportEventsMutation,
  useExportBackupMutation,
  useChooseBackupMutation,
  useRestoreBackupMutation,
  useHasRestorePointQuery,
  useOpenRestorePointsMutation
} = api
