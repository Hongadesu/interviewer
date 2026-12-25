import { ChevronDownIcon } from 'lucide-react'
import type { Guidance, GuidanceAction } from '@shared/guidance'
import { Button } from '@/components/ui/button'
import { GuidanceActionMenu } from './guidance-action-menu'
import { getActionLabel } from './labels'

export interface NextStepActionProps {
  company: string
  guidance: Guidance
  size?: 'xs' | 'sm'
  isPending?: boolean
  onAction: (action: GuidanceAction) => void
}

/** Offers equal choices in one menu, or a plain button when there is only one. */
export function NextStepAction({
  company,
  guidance: { actions, reason },
  size = 'sm',
  isPending = false,
  onAction
}: NextStepActionProps): React.JSX.Element | null {
  if (actions.length === 0) return null
  if (actions.length === 1) {
    const [action] = actions
    const label = getActionLabel(action, reason)
    return (
      <Button
        variant="outline"
        size={size}
        className="ml-auto"
        aria-label={`${label}：${company}`}
        disabled={isPending}
        onClick={() => onAction(action)}
      >
        {label}
      </Button>
    )
  }
  return (
    <GuidanceActionMenu
      actions={actions}
      reason={reason}
      isPending={isPending}
      onAction={onAction}
      trigger={
        <Button variant="outline" size={size} className="ml-auto" aria-label={`下一步：${company}`}>
          下一步
          <ChevronDownIcon />
        </Button>
      }
    />
  )
}
