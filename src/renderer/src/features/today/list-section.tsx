import { useId } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

export interface ListSectionProps {
  title: string
  count: number
  /** Shown instead of the children when the count is zero. */
  emptyMessage: React.ReactNode
  children: React.ReactNode
}

export function ListSection({
  title,
  count,
  emptyMessage,
  children
}: ListSectionProps): React.JSX.Element {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId}>
      <Card size="sm" className="gap-2">
        <CardHeader className="flex items-center gap-2">
          <h2 id={headingId} className="font-medium">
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
