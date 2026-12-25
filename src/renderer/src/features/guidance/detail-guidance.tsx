import { TriangleAlertIcon } from 'lucide-react'
import type { Guidance, GuidanceAction } from '@shared/guidance'
import { Button } from '@/components/ui/button'
import { ActionStatusBadge } from './action-status-badge'
import { GuidanceActionIcon } from './guidance-action-icon'
import { describeGuidance, getActionLabel } from './labels'

export interface DetailGuidanceProps {
  guidance: Guidance
  now: Date
  isPending?: boolean
  onAction: (action: GuidanceAction) => void
}

export function DetailGuidance({
  guidance,
  now,
  isPending = false,
  onAction
}: DetailGuidanceProps): React.JSX.Element {
  const { status, reason, actions } = guidance
  // Closing and equal choices must not look like the recommended step.
  const hasPrimaryAction =
    status !== 'stale' && reason.kind !== 'event_outside_stage' && actions[0]?.kind !== 'close'

  return (
    <section aria-label="目前狀態" className="flex flex-col gap-3 rounded-lg border bg-card p-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {status ? (
          <ActionStatusBadge status={status} />
        ) : (
          <TriangleAlertIcon aria-hidden className="size-4 shrink-0" />
        )}
        <p className="min-w-0 wrap-anywhere">{describeGuidance(guidance, now)}</p>
      </div>
      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {actions.map((action, index) => {
            const label = getActionLabel(action, reason)
            return (
              <Button
                key={label}
                variant={index === 0 && hasPrimaryAction ? 'default' : 'outline'}
                size="sm"
                disabled={isPending}
                onClick={() => onAction(action)}
              >
                <GuidanceActionIcon action={action} />
                {label}
              </Button>
            )
          })}
        </div>
      )}
    </section>
  )
}
