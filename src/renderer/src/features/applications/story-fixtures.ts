import type { ApplicationDetail, ApplicationSummary } from '@shared/applications'

export const STORY_NOW = new Date(2026, 11, 24, 10)

export function buildApplication(overrides: Partial<ApplicationSummary> = {}): ApplicationSummary {
  const enteredAt = new Date(2026, 11, 21, 15).toISOString()

  return {
    id: 1,
    company: 'XX科技',
    title: '前端工程師',
    stage: 'applied',
    outcome: null,
    stageEnteredAt: enteredAt,
    lastActivityAt: enteredAt,
    ...overrides
  }
}

export function buildApplicationDetail(
  overrides: Partial<ApplicationDetail> = {}
): ApplicationDetail {
  const summary = buildApplication()

  return {
    ...summary,
    url: '',
    location: '',
    workMode: null,
    salary: '',
    source: '',
    description: '',
    notes: '',
    createdAt: summary.stageEnteredAt,
    updatedAt: summary.stageEnteredAt,
    stageChanges: [
      {
        id: 1,
        fromStage: null,
        toStage: 'applied',
        outcome: null,
        changedAt: summary.stageEnteredAt
      }
    ],
    events: [],
    ...overrides
  }
}

export const COMPLETE_APPLICATION = buildApplicationDetail({
  stage: 'interviewing',
  url: 'https://example.com/jobs/frontend',
  location: '台北市信義區',
  workMode: 'hybrid',
  salary: '年薪 120–150 萬',
  source: '朋友內推',
  description: '負責產品前端架構與設計系統。\n\n條件：\n- 熟悉 React 與 TypeScript\n- 重視無障礙',
  notes: '內推人：小安。先準備設計系統的案例。',
  stageChanges: [
    {
      id: 1,
      fromStage: null,
      toStage: 'saved',
      outcome: null,
      changedAt: new Date(2026, 11, 10, 12).toISOString()
    },
    {
      id: 2,
      fromStage: 'saved',
      toStage: 'applied',
      outcome: null,
      changedAt: new Date(2026, 11, 14, 9).toISOString()
    },
    {
      id: 3,
      fromStage: 'applied',
      toStage: 'interviewing',
      outcome: null,
      changedAt: new Date(2026, 11, 21, 15).toISOString()
    }
  ]
})
