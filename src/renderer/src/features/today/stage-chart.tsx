import { Link, type To } from 'react-router'
import { STAGES, type Stage } from '@shared/applications'
import { STAGE_LABELS } from '@/features/applications/labels'
import { STAGE_COLORS } from '@/features/applications/stage-colors'
import { StageDot } from '@/features/applications/stage-dot'
import { cn } from '@/lib/utils'

export type ActiveStage = Exclude<Stage, 'closed'>

const ACTIVE_STAGES = STAGES.filter((stage): stage is ActiveStage => stage !== 'closed')

/** Keeps a single application from filling the whole row. */
const MIN_SCALE = 4

export interface StageChartProps {
  counts: Record<Stage, number>
  getStageLink: (stage: ActiveStage) => To
}

export function StageChart({ counts, getStageLink }: StageChartProps): React.JSX.Element {
  const scale = Math.max(MIN_SCALE, ...ACTIVE_STAGES.map((stage) => counts[stage]))

  return (
    <div className="flex flex-col gap-2">
      <ul className="-mx-2 flex flex-col">
        {ACTIVE_STAGES.map((stage) => (
          <li key={stage}>
            <Link
              to={getStageLink(stage)}
              className="flex h-9 items-center gap-2 rounded-md px-2 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <StageDot stage={stage} />
              <span className="w-14 shrink-0">{STAGE_LABELS[stage]}</span>
              <span className="flex min-w-0 flex-1 items-center gap-2">
                {counts[stage] > 0 && (
                  <span
                    aria-hidden
                    className={cn('h-4 min-w-1 rounded-r-sm', STAGE_COLORS[stage])}
                    // Reserves room for the number so that the longest bar is not squeezed.
                    style={{ width: `calc((100% - 2.5rem) * ${counts[stage] / scale})` }}
                  />
                )}
                <span
                  className={cn(
                    'font-medium tabular-nums',
                    counts[stage] === 0 && 'text-muted-foreground'
                  )}
                >
                  {counts[stage]}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">另有 {counts.closed} 個應徵已結束</p>
    </div>
  )
}
