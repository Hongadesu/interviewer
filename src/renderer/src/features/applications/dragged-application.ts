import type { ApplicationSummary } from '@shared/applications'

export function toDragData(application: ApplicationSummary): Record<string, unknown> {
  return { application }
}

export function getDraggedApplication(data: Record<string, unknown>): ApplicationSummary {
  return data.application as ApplicationSummary
}
