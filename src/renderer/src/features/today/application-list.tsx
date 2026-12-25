import type { ApplicationSummary } from '@shared/applications'
import type { GuidanceAction } from '@shared/guidance'
import type { GuidedApplication } from '@shared/today'
import { ApplicationRow } from './application-row'
import { ExpandableRows } from './expandable-rows'
import { ListSection } from './list-section'

export interface ApplicationListProps {
  title: string
  items: GuidedApplication[]
  emptyMessage: React.ReactNode
  now: Date
  /** The application whose action is in progress. */
  pendingId?: number | null
  onOpen: (applicationId: number) => void
  onAction: (application: ApplicationSummary, action: GuidanceAction) => void
}

export function ApplicationList({
  title,
  items,
  emptyMessage,
  now,
  pendingId,
  onOpen,
  onAction
}: ApplicationListProps): React.JSX.Element {
  return (
    <ListSection title={title} count={items.length} emptyMessage={emptyMessage}>
      <ExpandableRows label={title}>
        {items.map((item) => (
          <ApplicationRow
            key={item.application.id}
            item={item}
            now={now}
            isPending={item.application.id === pendingId}
            onOpen={() => onOpen(item.application.id)}
            onAction={(action) => onAction(item.application, action)}
          />
        ))}
      </ExpandableRows>
    </ListSection>
  )
}
