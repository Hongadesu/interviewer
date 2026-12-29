# interviewer

interviewer 是一款追蹤求職進度的桌面 app，把職缺收集到看板，記錄每筆應徵走到哪一步，並安排面試與期限。

**重視隱私**：應徵紀錄、面試筆記等資料只存在你的電腦上，不會上傳到任何伺服器。

**今天：先處理該處理的事**

> 打開 app 就能看到每筆應徵走到哪一步、未來七天有什麼行程，以及哪些應徵正等著你行動。到期的事可以直接在清單上處理。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/demo-stats-dark.png">
  <img src="assets/demo-stats-light.png" alt="今天頁面：應徵進度、近期行程與待處理事項">
</picture>

<br/>

**看板：掌握每筆應徵的進度**

> 從收藏、投遞、面試到 Offer，拖曳卡片就能更新階段。每張卡片會標示目前的狀態與下一個行程，需要你行動時也會建議下一步。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/demo-board-dark.png">
  <img src="assets/demo-board-light.png" alt="看板頁面：依階段分欄的應徵卡片">
</picture>

<br/>

**行事曆：安排面試與期限**

> 面試、測驗、期限和追蹤都在同一份行事曆上，拖曳即可改期，也能匯出到 Google 日曆等行事曆。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/demo-calendar-dark.png">
  <img src="assets/demo-calendar-light.png" alt="行事曆頁面：以月檢視顯示面試、測驗、期限與追蹤">
</picture>

## Get Started

```bash
git clone https://github.com/Hongadesu/interviewer.git
cd interviewer
nvm use 24.14.1
npm install
npm run dev
```

需要 Node.js 22.22 以上。專案結構、資料位置與指令請見 [DEVELOPMENT.md](DEVELOPMENT.md)。

## Features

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
