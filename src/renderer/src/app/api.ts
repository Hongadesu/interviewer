import { miniSerializeError, type SerializedError } from '@reduxjs/toolkit'
import { createApi, type BaseQueryFn } from '@reduxjs/toolkit/query/react'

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
  endpoints: () => ({})
})
