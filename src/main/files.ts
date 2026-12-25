import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { AppError } from './app-error'

const REASONS: Record<string, string> = {
  EACCES: '沒有權限',
  EPERM: '沒有權限，或檔案正被其他程式使用',
  EBUSY: '檔案正被其他程式使用',
  EROFS: '這個位置無法寫入',
  ENOSPC: '磁碟空間不足',
  ENOENT: '找不到這個位置'
}

/** Never leaves a partly written file under the final name. */
export function writeTextFile(path: string, content: string): void {
  const temporaryPath = `${path}.${process.pid}.tmp`
  try {
    writeFileSync(temporaryPath, content)
    renameSync(temporaryPath, path)
  } catch (error) {
    rmSync(temporaryPath, { force: true })
    throw toAppError('無法寫入檔案', error)
  }
}

export function readTextFile(path: string): string {
  try {
    return readFileSync(path, 'utf8')
  } catch (error) {
    throw toAppError('無法讀取檔案', error)
  }
}

function toAppError(message: string, error: unknown): AppError {
  console.error(error)
  const reason = REASONS[(error as NodeJS.ErrnoException).code ?? '']
  return new AppError(reason ? `${message}：${reason}` : message)
}
