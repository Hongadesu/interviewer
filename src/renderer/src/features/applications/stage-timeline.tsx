import type { StageChange } from '@shared/applications'
import { toLocalDate } from '@shared/local-date'
import { Badge } from '@/components/ui/badge'
import { OUTCOME_LABELS, STAGE_LABELS } from './labels'
import { StageDot } from './stage-dot'

export interface StageTimelineProps {
  /** Oldest first. */
  stageChanges: StageChange[]
}

export function StageTimeline({ stageChanges }: StageTimelineProps): React.JSX.Element {
  return (
    <ol reversed className="flex flex-col">
      {stageChanges.toReversed().map((change) => (
        <li key={change.id} className="group flex gap-3">
          <div className="flex flex-col items-center gap-1 pt-1.5">
            <StageDot stage={change.toStage} />
            <span aria-hidden className="w-px flex-1 bg-border group-last:hidden" />
          </div>
          <div className="flex flex-col gap-0.5 pb-4 text-sm group-last:pb-0">
            <span className="flex flex-wrap items-center gap-2">
              {describeChange(change)}
              {change.outcome && (
                <Badge variant="secondary">{OUTCOME_LABELS[change.outcome]}</Badge>
              )}
            </span>
            <time dateTime={change.changedAt} className="text-xs text-muted-foreground">
              {toLocalDate(new Date(change.changedAt))}
            </time>
          </div>
        </li>
      ))}
    </ol>
  )
}

function describeChange({ fromStage, toStage }: StageChange): string {
  return fromStage
    ? `從「${STAGE_LABELS[fromStage]}」移到「${STAGE_LABELS[toStage]}」`
    : `加入「${STAGE_LABELS[toStage]}」`
}
