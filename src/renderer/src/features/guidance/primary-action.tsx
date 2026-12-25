import { EllipsisIcon } from 'lucide-react'
import type { Guidance, GuidanceAction } from '@shared/guidance'
import { Button } from '@/components/ui/button'
import { GuidanceActionIcon } from './guidance-action-icon'
import { GuidanceActionMenu } from './guidance-action-menu'
import { getActionLabel } from './labels'

export interface PrimaryActionProps {
  company: string
  guidance: Guidance
  isPending?: boolean
  onAction: (action: GuidanceAction) => void
}

/** Offers the most relevant action directly and keeps the others in a menu. */
export function PrimaryAction({
  company,
  guidance: { actions, reason },
  isPending = false,
  onAction
}: PrimaryActionProps): React.JSX.Element | null {
  if (actions.length === 0) return null
  const [first, ...others] = actions
  const label = getActionLabel(first, reason)

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="outline"
        size="sm"
        aria-label={`${label}：${company}`}
        disabled={isPending}
        onClick={() => onAction(first)}
      >
        <GuidanceActionIcon action={first} />
        {label}
      </Button>
      {others.length > 0 && (
        <GuidanceActionMenu
          actions={others}
          reason={reason}
          isPending={isPending}
          onAction={onAction}
          trigger={
            <Button variant="ghost" size="icon-sm" aria-label={`其他操作：${company}`}>
              <EllipsisIcon />
            </Button>
          }
        />
      )}
    </div>
  )
}
