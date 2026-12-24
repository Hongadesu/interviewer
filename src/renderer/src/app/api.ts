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

export const api = createApi({
  reducerPath: 'api',
  baseQuery: ipcBaseQuery,
  tagTypes: ['Application'],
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
      invalidatesTags: [LIST_TAG]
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
      invalidatesTags: (_result, _error, { id }) => [LIST_TAG, { type: 'Application', id }]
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
      invalidatesTags: [LIST_TAG]
    })
  })
})

export const {
  useGetApplicationsQuery,
  useGetApplicationQuery,
  useCreateApplicationMutation,
  useUpdateApplicationMutation,
  useMoveApplicationMutation,
  useUndoMoveApplicationMutation,
  useDeleteApplicationMutation
} = api
