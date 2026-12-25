import { Link, type To } from 'react-router'
import { ACTION_STATUSES, type ActionStatus } from '@shared/guidance'
import { ActionStatusIcon } from '@/features/guidance/action-status-icon'
import { ACTION_STATUS_LABELS } from '@/features/guidance/labels'
import { cn } from '@/lib/utils'

// Follows the emphasis of `ActionStatusBadge`: solid now, filled when due, outlined otherwise.
const NOW = 'bg-primary text-primary-foreground'
const DUE = 'bg-muted-foreground/40 text-foreground'
const LATER = 'border border-muted-foreground/60 bg-muted text-muted-foreground'

const STATUS_FILLS: Record<ActionStatus, string> = {
  needs_action: NOW,
  deciding: DUE,
  scheduled: LATER,
  stale: DUE,
  waiting: LATER
}

export interface StatusChartProps {
  counts: Record<ActionStatus, number>
  getStatusLink: (status: ActionStatus) => To
}

export function StatusChart({ counts, getStatusLink }: StatusChartProps): React.JSX.Element {
  const presentStatuses = ACTION_STATUSES.filter((status) => counts[status] > 0)

  return (
    <div className="flex flex-col gap-2">
      {presentStatuses.length > 0 ? (
        // The legend offers the same links by name, so the bar only serves pointers.
        <div aria-hidden className="flex h-7 gap-0.5">
          {presentStatuses.map((status) => (
            <Link
              key={status}
              to={getStatusLink(status)}
              tabIndex={-1}
              title={`${ACTION_STATUS_LABELS[status]} ${counts[status]}`}
              className={cn(
                '@container flex min-w-1.5 basis-0 items-center justify-center rounded-sm hover:opacity-80',
                STATUS_FILLS[status]
              )}
              style={{ flexGrow: counts[status] }}
            >
              <ActionStatusIcon status={status} className="hidden size-3.5 @min-[1.25rem]:block" />
            </Link>
          ))}
        </div>
      ) : (
        <p className="flex h-7 items-center justify-center rounded-sm border border-dashed text-xs text-muted-foreground">
          沒有進行中的應徵
        </p>
      )}
      <ul className="-mx-2 flex flex-col">
        {ACTION_STATUSES.map((status) => (
          <li key={status}>
            <Link
              to={getStatusLink(status)}
              className="flex h-7 items-center gap-2 rounded-md px-2 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span
                aria-hidden
                className={cn(
                  'flex size-5 items-center justify-center rounded-sm',
                  STATUS_FILLS[status]
                )}
              >
                <ActionStatusIcon status={status} className="size-3.5" />
              </span>
              {ACTION_STATUS_LABELS[status]}
              <span
                className={cn(
                  'ml-auto font-medium tabular-nums',
                  counts[status] === 0 && 'text-muted-foreground'
                )}
              >
                {counts[status]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
