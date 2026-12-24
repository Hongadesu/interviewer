import type { ApplicationSummary, MoveApplicationInput } from '@shared/applications'

/** Predicts the list after a move; only the order within each stage is meaningful. */
export function applyMove(
  applications: ApplicationSummary[],
  { id, stage, outcome = null, index = 0 }: MoveApplicationInput,
  now: Date
): ApplicationSummary[] {
  const current = applications.find((application) => application.id === id)
  if (!current) return applications

  const timestamp = now.toISOString()
  const moved =
    current.stage === stage
      ? current
      : { ...current, stage, outcome, stageEnteredAt: timestamp, lastActivityAt: timestamp }
  const others = applications.filter((application) => application.id !== id)
  const next = others.filter((application) => application.stage === stage)[index]

  return next ? others.toSpliced(others.indexOf(next), 0, moved) : [...others, moved]
}
