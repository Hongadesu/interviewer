## 安裝

需要 Node.js 22.22 以上（建議版本見 `.nvmrc`）。

```bash
nvm use 24.14.1
npm install
npm run dev
```

## Concepts

### Project Structure

技術：Electron + React 19 + TypeScript + React Router + Redux Toolkit + Tailwind CSS v4 + shadcn (Base UI) + FullCalendar + SQLite + electron-vite

```
src/
  shared/           IPC 契約與三端共用型別
  main/             主程序；驗證 IPC 輸入，db/ 內為 SQLite 連線、migration、repository
  preload/          以 contextBridge 暴露 window.api
  renderer/src/
    app/            store、RTK Query api、router
    components/ui/  shadcn 元件
    features/       功能元件與 stories
    pages/          路由頁面
```

- 新增一項資料操作：`shared/ipc.ts` → `main/db` → `main/ipc.ts` → `preload/index.ts` → `renderer/src/app/api.ts`
- 修改資料表：在 `main/db/migrations.ts` 陣列尾端新增一筆 SQL
- 行事曆只使用 `@fullcalendar/react` v7，不要混用 v6 的 `@fullcalendar/*` 套件

### Database

SQLite 資料庫位於 Electron 的 `userData` 目錄。開發與打包使用不同的資料庫，避免開發中的變更影響真實資料。Windows 的位置：

- **打包後的 app**：`%APPDATA%\interviewer\app.db`
- **從原始碼執行**（`npm run dev`、`npm start`）：`%APPDATA%\interviewer-dev\app.db`

執行時可用 `--user-data-dir` 指定其他目錄。

- **備份**：請使用設定頁的「匯出備份」。備份檔沒有加密，內含筆記等個人資料
- **還原前的自動備份**：存在同一目錄的 `backups\`，保留最近 3 份
- **資料庫損壞時**：app 會詢問是否以空白資料開始；損壞的檔案改名為 `app.damaged-*.db` 並保留
- **解除安裝**：不會刪除資料

### Scripts

| 指令                                | 用途                                          |
| ----------------------------------- | --------------------------------------------- |
| `npm run dev`                       | 開發模式（HMR）                               |
| `npm run storybook`                 | 元件展示，http://localhost:6006               |
| `npm test`                          | 全部測試                                      |
| `npm run test:unit`                 | main（Node）與 renderer（happy-dom）測試      |
| `npm run test:storybook`            | 在 Chromium 中測試所有 story（含 a11y）       |
| `npm run typecheck`、`npm run lint` | 靜態檢查                                      |
| `npm run build:win`                 | 打包安裝檔至 `dist/`（另有 `:mac`、`:linux`） |

Windows 安裝檔沒有簽章，首次執行時 SmartScreen 可能會警告。

首次執行 story 測試前，需先執行 `npx playwright install chromium`。

### shadcn Management

新增 shadcn 元件

```bash
npx shadcn@latest add dialog
```

CLI 會把依賴加到 `dependencies`；renderer 的套件已由 Vite 打包，可移到 `devDependencies` 以縮小安裝檔。
