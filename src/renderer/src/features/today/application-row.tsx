import type { GuidanceAction } from '@shared/guidance'
import type { GuidedApplication } from '@shared/today'
import { STAGE_LABELS } from '@/features/applications/labels'
import { StageDot } from '@/features/applications/stage-dot'
import { describeGuidance } from '@/features/guidance/labels'
import { NextStepAction } from '@/features/guidance/next-step-action'
import { PrimaryAction } from '@/features/guidance/primary-action'

export interface ApplicationRowProps {
  item: GuidedApplication
  now: Date
  isPending?: boolean
  onOpen: () => void
  onAction: (action: GuidanceAction) => void
}

export function ApplicationRow({
  item: { application, guidance, otherEventCount },
  now,
  isPending,
  onOpen,
  onAction
}: ApplicationRowProps): React.JSX.Element {
  const { company, title, stage } = application
  // The choices for a stale application are equal, so none of them stands out.
  const Action = guidance.status === 'stale' ? NextStepAction : PrimaryAction

  return (
    <div
      data-row-id={application.id}
      className="relative grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_12rem] items-center gap-4 px-3 py-2.5 hover:bg-muted/50"
    >
      {/* The pseudo-element makes the whole row clickable without nesting the actions. */}
      <button
        type="button"
        onClick={onOpen}
        className="min-w-0 text-left outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-3 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
      >
        <span className="line-clamp-2 font-medium wrap-anywhere">{company}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <StageDot stage={stage} />
          <span className="shrink-0">{STAGE_LABELS[stage]}</span>
          <span aria-hidden>·</span>
          <span className="truncate">{title}</span>
        </span>
      </button>
      <div className="min-w-0">
        <p className="wrap-anywhere">{describeGuidance(guidance, now)}</p>
        {otherEventCount > 0 && (
          <p className="mt-0.5 text-xs text-muted-foreground">
            另有 {otherEventCount} 個行程待處理
          </p>
        )}
      </div>
      <div className="relative z-10 justify-self-end">
        <Action company={company} guidance={guidance} isPending={isPending} onAction={onAction} />
      </div>
    </div>
  )
}
