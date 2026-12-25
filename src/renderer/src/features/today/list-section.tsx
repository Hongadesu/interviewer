import { useId } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

export interface ListSectionProps {
  title: string
  count: number
  /** Shown instead of the children when the count is zero. */
  emptyMessage: React.ReactNode
  children: React.ReactNode
  ref?: React.Ref<HTMLElement>
}

export function ListSection({
  title,
  count,
  emptyMessage,
  children,
  ref
}: ListSectionProps): React.JSX.Element {
  const headingId = useId()
  return (
    <section ref={ref} aria-labelledby={headingId}>
      <Card size="sm" className="gap-2">
        <CardHeader className="flex items-center gap-2">
          <h2
            id={headingId}
            tabIndex={-1}
            className="rounded-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {title}
          </h2>
          <span className="text-muted-foreground tabular-nums">{count}</span>
        </CardHeader>
        <CardContent className="px-0">
          {count > 0 ? (
            children
          ) : (
            <p className="flex items-center justify-center gap-2 px-3 py-4 text-muted-foreground">
              {emptyMessage}
            </p>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
