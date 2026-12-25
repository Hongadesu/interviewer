import { ChevronDownIcon } from 'lucide-react'
import type { Guidance, GuidanceAction } from '@shared/guidance'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { GuidanceActionIcon } from './guidance-action-icon'
import { describeGuidance, getActionLabel } from './labels'

export interface CardGuidanceProps {
  company: string
  guidance: Guidance
  now: Date
  isPending?: boolean
  onAction: (action: GuidanceAction) => void
}

/** Renders nothing when there is nothing to do, because the card already shows the status. */
export function CardGuidance({
  company,
  guidance,
  now,
  isPending = false,
  onAction
}: CardGuidanceProps): React.JSX.Element | null {
  const { actions, reason } = guidance
  if (actions.length === 0) return null

  const [first] = actions
  const firstLabel = getActionLabel(first, reason)

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-2.5">
      <p className="min-w-24 flex-1 text-xs wrap-anywhere">{describeGuidance(guidance, now)}</p>
      {actions.length === 1 ? (
        <Button
          variant="outline"
          size="xs"
          className="ml-auto"
          aria-label={`${firstLabel}：${company}`}
          disabled={isPending}
          onClick={() => onAction(first)}
        >
          {firstLabel}
        </Button>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger
            disabled={isPending}
            render={
              <Button
                variant="outline"
                size="xs"
                className="ml-auto"
                aria-label={`下一步：${company}`}
              />
            }
          >
            下一步
            <ChevronDownIcon />
          </DropdownMenuTrigger>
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
      )}
    </div>
  )
}
