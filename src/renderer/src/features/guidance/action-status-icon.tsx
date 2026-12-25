import {
  BellRingIcon,
  CalendarCheckIcon,
  CircleAlertIcon,
  CircleQuestionMarkIcon,
  HourglassIcon,
  type LucideIcon
} from 'lucide-react'
import type { ActionStatus } from '@shared/guidance'

const ACTION_STATUS_ICONS: Record<ActionStatus, LucideIcon> = {
  needs_action: CircleAlertIcon,
  deciding: CircleQuestionMarkIcon,
  scheduled: CalendarCheckIcon,
  stale: BellRingIcon,
  waiting: HourglassIcon
}

export interface ActionStatusIconProps {
  status: ActionStatus
  className?: string
}

/** Decorative; always pair it with the status name. */
export function ActionStatusIcon({ status, className }: ActionStatusIconProps): React.JSX.Element {
  const Icon = ACTION_STATUS_ICONS[status]
  return <Icon aria-hidden className={className} />
}
