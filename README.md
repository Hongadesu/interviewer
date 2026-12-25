# interviewer

追蹤求職進度的桌面 app：把職缺收集到看板，記錄每筆應徵走到哪一步，並安排面試與期限。資料只存在本機。

技術：Electron + React 19 + TypeScript + React Router + Redux Toolkit + Tailwind CSS v4 + shadcn (Base UI) + FullCalendar + SQLite，以 electron-vite 建置。

## 開始

需要 Node.js 22.22 以上（建議版本見 `.nvmrc`）。

```bash
nvm use 24.14.1
npm install
npm run dev
```

## 功能

- **今天**（首頁）
  - 三個圖表：走到哪一步、什麼時候、球在誰手上，點擊可開啟對應的看板或行事曆
  - 直接在清單處理到期的事、開啟會議連結，或追蹤太久沒消息的應徵
- **看板**
  - 收藏、已投遞、面試階段、Offer、已結束五個階段
  - 以拖曳或卡片選單換欄與排序，移動後可短暫復原
  - 依公司或職稱搜尋
  - 卡片顯示下一個行程
- **引導**
  - 依階段、行程與時間推算「球在誰手上」：需要處理、待決定、已排程、該追蹤、等待中
  - 卡片與詳情顯示原因和下一步按鈕，只建議、不自動移動卡片
  - 面試或測驗不在「面試階段」時列為需要處理
  - 看板可依行動狀態篩選
- **應徵**
  - 任何頁面都能以 `Ctrl/Cmd + N` 新增，只需公司和職稱
  - 詳情包含職缺描述、筆記，以及合併階段與行程的時間軸
- **行程**
  - 面試、測驗、期限、追蹤四種類型，可從卡片、詳情或行事曆新增
  - 面試可記錄輪次、會議連結、準備筆記、結果與回顧
  - 時間重疊時標示衝突對象，但不阻止儲存
- **行事曆**
  - 月與週檢視，可依類型篩選
  - 拖曳即可改期，並可短暫復原
- **匯出 `.ics`**
  - 從行事曆頁匯出所有即將到來且類型有顯示的行程，或從詳情匯出單一行程
  - 可匯入 Google 日曆等行事曆，檔案內附提醒
- **備份與還原**（設定頁）
  - 將所有應徵與行程存成一個 JSON 檔；還原會取代現有資料，並先自動備份

## 資料位置

SQLite 資料庫位於 Electron 的 `userData` 目錄。開發與打包使用不同的資料庫，避免開發中的變更影響真實資料。Windows 的位置：

- **打包後的 app**：`%APPDATA%\interviewer\app.db`
- **從原始碼執行**（`npm run dev`、`npm start`）：`%APPDATA%\interviewer-dev\app.db`

執行時可用 `--user-data-dir` 指定其他目錄。

- **備份**：請使用設定頁的「匯出備份」。備份檔沒有加密，內含筆記等個人資料
- **還原前的自動備份**：存在同一目錄的 `backups\`，保留最近 3 份
- **資料庫損壞時**：app 會詢問是否以空白資料開始；損壞的檔案改名為 `app.damaged-*.db` 並保留
- **解除安裝**：不會刪除資料

## 指令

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

## 結構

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

新增一項資料操作：`shared/ipc.ts` → `main/db` → `main/ipc.ts` → `preload/index.ts` → `renderer/src/app/api.ts`。
修改資料表：在 `main/db/migrations.ts` 陣列尾端新增一筆 SQL。
行事曆只使用 `@fullcalendar/react` v7，不要混用 v6 的 `@fullcalendar/*` 套件。

## 新增 shadcn 元件

```bash
npx shadcn@latest add dialog
```

CLI 會把依賴加到 `dependencies`；renderer 的套件已由 Vite 打包，可移到 `devDependencies` 以縮小安裝檔。
