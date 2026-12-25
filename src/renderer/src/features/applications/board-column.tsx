import { Children, useId } from 'react'
import { ChevronsLeftIcon, ChevronsRightIcon } from 'lucide-react'
import type { Stage } from '@shared/applications'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { STAGE_LABELS } from './labels'
import { StageDot } from './stage-dot'

export interface BoardColumnProps {
  stage: Stage
  count: number
  children?: React.ReactNode
  emptyMessage?: string
  isDropTarget?: boolean
  /** Points out the column, for example after arriving from a chart. */
  isHighlighted?: boolean
  isCollapsed?: boolean
  /** Omit to make the column non-collapsible. */
  onCollapsedChange?: (isCollapsed: boolean) => void
  ref?: React.Ref<HTMLElement>
}

export function BoardColumn({
  stage,
  count,
  children,
  emptyMessage = '尚無應徵',
  isDropTarget = false,
  isHighlighted = false,
  isCollapsed = false,
  onCollapsedChange,
  ref
}: BoardColumnProps): React.JSX.Element {
  const headingId = useId()
  const label = STAGE_LABELS[stage]
  const className = cn(
    'flex h-full flex-col rounded-xl bg-muted/60 transition-[background-color,box-shadow] duration-300',
    'data-highlighted:ring-2 data-highlighted:ring-primary',
    isDropTarget && 'bg-accent ring-2 ring-ring'
  )

  if (isCollapsed) {
    return (
      <section
        ref={ref}
        data-stage={stage}
        data-highlighted={isHighlighted || undefined}
        aria-label={label}
        className={cn(className, 'w-11 shrink-0')}
      >
        <button
          type="button"
          aria-expanded={false}
          aria-label={`展開${label}，${count} 筆`}
          onClick={() => onCollapsedChange?.(false)}
          className="flex flex-1 flex-col items-center gap-3 rounded-xl py-3 text-sm outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ChevronsLeftIcon className="size-4 text-muted-foreground" />
          <StageDot stage={stage} />
          <span className="font-medium [writing-mode:vertical-rl]">{label}</span>
          <span className="text-muted-foreground tabular-nums">{count}</span>
        </button>
      </section>
    )
  }

  return (
    <section
      ref={ref}
      data-stage={stage}
      data-highlighted={isHighlighted || undefined}
      aria-labelledby={headingId}
      className={cn(className, 'min-w-40 flex-1 basis-0')}
    >
      <header className="flex h-11 items-center gap-2 px-3">
        <StageDot stage={stage} />
        <h2
          id={headingId}
          // Links to the column move focus here.
          tabIndex={-1}
          className="rounded-sm text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {label}
        </h2>
        <span className="text-sm text-muted-foreground tabular-nums">{count}</span>
        {onCollapsedChange && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="-mr-1 ml-auto"
            aria-expanded
            aria-label={`收合${label}`}
            onClick={() => onCollapsedChange(true)}
          >
            <ChevronsRightIcon />
          </Button>
        )}
      </header>
      {Children.count(children) > 0 ? (
        <ul className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-2 pt-1 pb-3">
          {Children.map(children, (child) => (
            <li>{child}</li>
          ))}
        </ul>
      ) : (
        <p className="mx-2 rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
          {emptyMessage}
        </p>
      )}
    </section>
  )
}
