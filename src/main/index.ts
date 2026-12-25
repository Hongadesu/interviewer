import { join } from 'node:path'
import { app, BrowserWindow, shell } from 'electron'
import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import type { Db } from './db'
import { createApplicationsRepository } from './db/applications'
import { createBackupRepository } from './db/backup'
import { createEventsRepository } from './db/events'
import { confirmStartOver, fileDialogs, showOpenFailure } from './dialogs'
import { createFileTransfer } from './file-transfer'
import { registerIpc } from './ipc'
import { openAppDatabase } from './open-app-database'
import { createRestorePoints } from './restore-points'

// Keeps unreleased migrations away from real data. Must run before the app is ready.
if (is.dev && !app.commandLine.hasSwitch('user-data-dir')) {
  app.setPath('userData', join(app.getPath('appData'), 'interviewer-dev'))
}

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1080,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow.show())

  // Prevent untrusted URLs from launching arbitrary protocol handlers.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function openDatabaseOrExplain(): Db | null {
  try {
    return openAppDatabase(join(app.getPath('userData'), 'app.db'), confirmStartOver)
  } catch (error) {
    console.error(error)
    showOpenFailure(error)
    return null
  }
}

function showExistingWindow(): void {
  const [window] = BrowserWindow.getAllWindows()
  if (!window) return
  if (window.isMinimized()) window.restore()
  window.focus()
}

function start(): void {
  electronApp.setAppUserModelId('com.interviewer.app')

  // Toggles DevTools with F12 in development and blocks reload in production.
  app.on('browser-window-created', (_, window) => optimizer.watchWindowShortcuts(window))

  const db = openDatabaseOrExplain()
  if (!db) {
    app.quit()
    return
  }
  app.on('will-quit', () => db.close())
  const applications = createApplicationsRepository(db)
  const events = createEventsRepository(db, applications)
  const files = createFileTransfer({
    events,
    backup: createBackupRepository(db, applications),
    restorePoints: createRestorePoints(join(app.getPath('userData'), 'backups')),
    dialogs: fileDialogs
  })
  registerIpc({ applications, events, files })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
}

// A second instance would keep showing old data after a restore in the first.
if (app.requestSingleInstanceLock()) {
  app.on('second-instance', showExistingWindow)
  app.whenReady().then(start)
} else {
  app.quit()
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
