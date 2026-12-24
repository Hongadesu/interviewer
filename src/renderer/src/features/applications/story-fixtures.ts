import type { ApplicationSummary } from '@shared/applications'

export const STORY_NOW = new Date(2026, 11, 24, 10)

export function buildApplication(overrides: Partial<ApplicationSummary> = {}): ApplicationSummary {
  const enteredAt = new Date(2026, 11, 21, 15).toISOString()

  return {
    id: 1,
    company: '晨星科技',
    title: '前端工程師',
    stage: 'applied',
    outcome: null,
    stageEnteredAt: enteredAt,
    lastActivityAt: enteredAt,
    ...overrides
  }
}
