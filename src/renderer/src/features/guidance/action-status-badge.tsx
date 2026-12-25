import type { ActionStatus } from '@shared/guidance'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { ActionStatusIcon } from './action-status-icon'
import { ACTION_STATUS_LABELS } from './labels'

// The emphasis follows whose turn it is: solid now, filled when due, outlined otherwise.
const VARIANTS: Record<ActionStatus, React.ComponentProps<typeof Badge>['variant']> = {
  needs_action: 'default',
  deciding: 'secondary',
  stale: 'secondary',
  scheduled: 'outline',
  waiting: 'outline'
}

export interface ActionStatusBadgeProps {
  status: ActionStatus
}

export function ActionStatusBadge({ status }: ActionStatusBadgeProps): React.JSX.Element {
  const variant = VARIANTS[status]
  return (
    <Badge variant={variant} className={cn(variant === 'outline' && 'text-muted-foreground')}>
      <ActionStatusIcon status={status} />
      {ACTION_STATUS_LABELS[status]}
    </Badge>
  )
}
