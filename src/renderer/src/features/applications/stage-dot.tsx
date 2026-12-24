import type { Stage } from '@shared/applications'
import { cn } from '@/lib/utils'

const STAGE_COLORS: Record<Stage, string> = {
  saved: 'bg-slate-400',
  applied: 'bg-blue-500',
  interviewing: 'bg-amber-500',
  offer: 'bg-emerald-500',
  closed: 'bg-zinc-300 dark:bg-zinc-600'
}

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
