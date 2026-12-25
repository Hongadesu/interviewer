import type { Stage } from '@shared/applications'

export const STAGE_COLORS: Record<Stage, string> = {
  saved: 'bg-slate-400',
  applied: 'bg-blue-500',
  interviewing: 'bg-amber-500',
  offer: 'bg-emerald-500',
  closed: 'bg-zinc-300 dark:bg-zinc-600'
}
