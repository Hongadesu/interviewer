import type { SerializedError } from '@reduxjs/toolkit'

export function getErrorMessage(error: SerializedError | undefined): string | undefined {
  return error && (error.message ?? '發生未預期的錯誤，請再試一次')
}
