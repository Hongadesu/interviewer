import type { Guidance, GuidanceAction } from '@shared/guidance'
import { describeGuidance } from './labels'
import { NextStepAction } from './next-step-action'

export interface CardGuidanceProps {
  company: string
  guidance: Guidance
  now: Date
  isPending?: boolean
  onAction: (action: GuidanceAction) => void
}

/** Renders nothing when there is nothing to do, because the card already shows the status. */
export function CardGuidance({
  company,
  guidance,
  now,
  isPending = false,
  onAction
}: CardGuidanceProps): React.JSX.Element | null {
  if (guidance.actions.length === 0) return null

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-2.5">
      <p className="min-w-24 flex-1 text-xs wrap-anywhere">{describeGuidance(guidance, now)}</p>
      <NextStepAction
        company={company}
        guidance={guidance}
        size="xs"
        isPending={isPending}
        onAction={onAction}
      />
    </div>
  )
}
