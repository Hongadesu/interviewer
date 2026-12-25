import type { Guidance, GuidanceAction } from '@shared/guidance'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { GuidanceActionIcon } from './guidance-action-icon'
import { getActionLabel } from './labels'

export interface GuidanceActionMenuProps extends Pick<Guidance, 'actions' | 'reason'> {
  /** The button that opens the menu. */
  trigger: React.ReactElement
  isPending?: boolean
  onAction: (action: GuidanceAction) => void
}

export function GuidanceActionMenu({
  actions,
  reason,
  trigger,
  isPending,
  onAction
}: GuidanceActionMenuProps): React.JSX.Element {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger disabled={isPending} render={trigger} />
      <DropdownMenuContent align="end" className="w-44">
        {actions.map((action) => {
          const label = getActionLabel(action, reason)
          return (
            <DropdownMenuItem key={label} onClick={() => onAction(action)}>
              <GuidanceActionIcon action={action} />
              {label}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
