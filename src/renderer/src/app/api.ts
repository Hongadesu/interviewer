import { miniSerializeError, type SerializedError } from '@reduxjs/toolkit'
import { createApi, type BaseQueryFn } from '@reduxjs/toolkit/query/react'
import type { CreateNoteInput, Note } from '@shared/ipc'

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

export const api = createApi({
  reducerPath: 'api',
  baseQuery: ipcBaseQuery,
  tagTypes: ['Note'],
  endpoints: (build) => ({
    getNotes: build.query<Note[], void>({
      query: () => () => window.api.notes.list(),
      providesTags: ['Note']
    }),
    createNote: build.mutation<Note, CreateNoteInput>({
      query: (input) => () => window.api.notes.create(input),
      invalidatesTags: ['Note']
    }),
    removeNote: build.mutation<null, number>({
      query: (id) => () => window.api.notes.remove(id),
      invalidatesTags: ['Note']
    })
  })
})

export const { useGetNotesQuery, useCreateNoteMutation, useRemoveNoteMutation } = api
