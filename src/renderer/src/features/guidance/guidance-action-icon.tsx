import {
  ArchiveIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  BanIcon,
  CalendarClockIcon,
  CalendarPlusIcon,
  CheckIcon,
  HourglassIcon
} from 'lucide-react'
import type { GuidanceAction } from '@shared/guidance'

export interface GuidanceActionIconProps {
  action: GuidanceAction
}

export function GuidanceActionIcon({ action }: GuidanceActionIconProps): React.JSX.Element {
  switch (action.kind) {
    case 'record_result':
    case 'complete':
      return <CheckIcon aria-hidden />
    case 'reschedule':
      return <CalendarClockIcon aria-hidden />
    case 'cancel':
      return <BanIcon aria-hidden />
    case 'move':
      return action.stage === 'saved' ? (
        <ArrowLeftIcon aria-hidden />
      ) : (
        <ArrowRightIcon aria-hidden />
      )
    case 'close':
      return <ArchiveIcon aria-hidden />
    case 'create_event':
      return action.type === 'follow_up' ? (
        <HourglassIcon aria-hidden />
      ) : (
        <CalendarPlusIcon aria-hidden />
      )
  }
}
