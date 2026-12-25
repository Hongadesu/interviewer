import { BrowserWindow, dialog, shell } from 'electron'
import { AppError } from './app-error'
import type { FileDialogs, FileType } from './file-transfer'

export const fileDialogs: FileDialogs = {
  chooseSavePath: async (defaultName, type) => {
    const { canceled, filePath } = await dialog.showSaveDialog(getWindow(), {
      defaultPath: defaultName,
      filters: [toFilter(type)]
    })
    return canceled ? null : filePath
  },
  chooseFile: async (type) => {
    const { canceled, filePaths } = await dialog.showOpenDialog(getWindow(), {
      properties: ['openFile'],
      filters: [toFilter(type)]
    })
    return canceled ? null : filePaths[0]
  },
  openFolder: async (path) => {
    const problem = await shell.openPath(path)
    if (!problem) return
    console.error(problem)
    throw new AppError('無法開啟資料夾')
  }
}

export function confirmStartOver(): boolean {
  const choice = dialog.showMessageBoxSync({
    type: 'error',
    title: 'Interviewer',
    message: '資料庫已損壞，無法讀取',
    detail:
      '可以先以空白資料開始，再到「設定」從備份檔還原。損壞的檔案會保留在資料目錄，不會刪除。',
    buttons: ['以空白資料開始', '結束'],
    defaultId: 1,
    cancelId: 1,
    noLink: true
  })
  return choice === 0
}

export function showOpenFailure(error: unknown): void {
  const reason = error instanceof Error ? error.message : String(error)
  dialog.showErrorBox(
    '無法開啟資料庫',
    `資料沒有被更動。請確認磁碟空間足夠，且檔案沒有被其他程式使用，再重新開啟 app。\n\n${reason}`
  )
}

function getWindow(): BrowserWindow {
  return BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
}

function toFilter({ name, extension }: FileType): Electron.FileFilter {
  return { name, extensions: [extension] }
}
