# interviewer

Electron + React 19 + TypeScript + React Router + Redux Toolkit + Tailwind CSS v4 + shadcn (Base UI) + SQLite，以 electron-vite 建置。

## 開始

需要 Node.js 22.22 以上（建議版本見 `.nvmrc`）。

```bash
nvm use 24.14.1
npm install
npm run dev
```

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

首次執行 story 測試前，需先執行 `npx playwright install chromium`。

## 結構

```
src/
  shared/ipc.ts     IPC 契約，三端共用型別
  main/             主程序；db/ 內為 SQLite 連線、migration、repository
  preload/          以 contextBridge 暴露 window.api
  renderer/src/
    app/            store、RTK Query api、router
    components/ui/  shadcn 元件
    features/       功能元件與 stories
    pages/          路由頁面
```

新增一項資料操作：`shared/ipc.ts` → `main/db` → `main/ipc.ts` → `preload/index.ts` → `renderer/src/app/api.ts`。
修改資料表：在 `main/db/migrations.ts` 陣列尾端新增一筆 SQL。

## 新增 shadcn 元件

```bash
npx shadcn@latest add dialog
```

CLI 會把依賴加到 `dependencies`；renderer 的套件已由 Vite 打包，可移到 `devDependencies` 以縮小安裝檔。
