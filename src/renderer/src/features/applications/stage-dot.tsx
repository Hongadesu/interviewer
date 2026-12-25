import type { Stage } from '@shared/applications'
import { cn } from '@/lib/utils'
import { STAGE_COLORS } from './stage-colors'

export interface StageDotProps {
  stage: Stage
  className?: string
}

/** Decorative; always pair it with the stage name. */
export function StageDot({ stage, className }: StageDotProps): React.JSX.Element {
  return (
    <span
      aria-hidden
      className={cn('size-2 shrink-0 rounded-full', STAGE_COLORS[stage], className)}
    />
  )
}
