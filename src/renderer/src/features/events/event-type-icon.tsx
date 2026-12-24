import { ClipboardPenIcon, FlagIcon, MailIcon, UsersIcon, type LucideIcon } from 'lucide-react'
import type { EventType } from '@shared/events'
import { cn } from '@/lib/utils'

const EVENT_TYPE_ICONS: Record<EventType, LucideIcon> = {
  interview: UsersIcon,
  assessment: ClipboardPenIcon,
  deadline: FlagIcon,
  follow_up: MailIcon
}

const EVENT_TYPE_COLORS: Record<EventType, string> = {
  interview: 'text-violet-700 dark:text-violet-300',
  assessment: 'text-sky-700 dark:text-sky-300',
  deadline: 'text-orange-700 dark:text-orange-300',
  follow_up: 'text-teal-700 dark:text-teal-300'
}

export interface EventTypeIconProps {
  type: EventType
  className?: string
}

/** Decorative; always pair it with the type name. */
export function EventTypeIcon({ type, className }: EventTypeIconProps): React.JSX.Element {
  const Icon = EVENT_TYPE_ICONS[type]
  return (
    <Icon aria-hidden className={cn('size-3.5 shrink-0', EVENT_TYPE_COLORS[type], className)} />
  )
}
