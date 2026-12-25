import { ACTION_STATUSES, type ActionStatus } from '@shared/guidance'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ActionStatusIcon } from './action-status-icon'
import { ACTION_STATUS_LABELS } from './labels'

export interface ActionStatusFilterProps {
  /** `null` shows every status. */
  value: ActionStatus | null
  counts: Record<ActionStatus, number>
  onValueChange: (status: ActionStatus | null) => void
}

/** Pressing the selected status again clears the filter. */
export function ActionStatusFilter({
  value,
  counts,
  onValueChange
}: ActionStatusFilterProps): React.JSX.Element {
  return (
    <div role="group" aria-label="依狀態篩選" className="flex flex-wrap gap-1">
      {ACTION_STATUSES.map((status) => {
        const isSelected = status === value
        return (
          <Button
            key={status}
            variant={isSelected ? 'default' : 'ghost'}
            size="sm"
            aria-pressed={isSelected}
            className={cn(!isSelected && counts[status] === 0 && 'text-muted-foreground')}
            onClick={() => onValueChange(isSelected ? null : status)}
          >
            <ActionStatusIcon status={status} />
            {ACTION_STATUS_LABELS[status]}
            <span className="tabular-nums">{counts[status]}</span>
          </Button>
        )
      })}
    </div>
  )
}
