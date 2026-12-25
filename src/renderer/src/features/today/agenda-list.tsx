import { useId } from 'react'
import type { ApplicationSummary } from '@shared/applications'
import type { EventSummary } from '@shared/events'
import type { GuidanceAction } from '@shared/guidance'
import { parseLocalDate } from '@shared/local-date'
import type { Agenda, AgendaItem } from '@shared/today'
import { formatShortDate } from '@/features/events/event-time'
import { EventRow } from './event-row'
import { ExpandableRows, Rows } from './expandable-rows'
import { ListSection } from './list-section'

export interface AgendaListProps {
  agenda: Agenda
  now: Date
  /** The application whose action is in progress. */
  pendingId?: number | null
  onOpen: (event: EventSummary) => void
  onAction: (application: ApplicationSummary, action: GuidanceAction) => void
}

export function AgendaList({
  agenda: { passed, days },
  now,
  pendingId,
  onOpen,
  onAction
}: AgendaListProps): React.JSX.Element {
  const count = days.reduce((total, { items }) => total + items.length, passed.length)

  const renderRow = (item: AgendaItem, groupDate?: string): React.JSX.Element => (
    <EventRow
      key={item.event.id}
      item={item}
      now={now}
      groupDate={groupDate}
      isPending={item.application.id === pendingId}
      onOpen={() => onOpen(item.event)}
      onAction={(action) => onAction(item.application, action)}
    />
  )

  return (
    <ListSection title="行程" count={count} emptyMessage="沒有逾期的行程，接下來 7 天也沒有安排">
      <div className="flex flex-col gap-3">
        {passed.length > 0 && (
          <AgendaGroup title="逾期" count={passed.length}>
            <ExpandableRows label="逾期">{passed.map((item) => renderRow(item))}</ExpandableRows>
          </AgendaGroup>
        )}
        {days.map(({ date, items }, index) => {
          if (items.length === 0) return null
          const dateText = formatShortDate(parseLocalDate(date))
          return (
            <AgendaGroup
              key={date}
              title={index === 0 ? `今天 ${dateText}` : dateText}
              count={items.length}
            >
              <Rows>{items.map((item) => renderRow(item, date))}</Rows>
            </AgendaGroup>
          )
        })}
      </div>
    </ListSection>
  )
}

interface AgendaGroupProps {
  title: string
  count: number
  children: React.ReactNode
}

function AgendaGroup({ title, count, children }: AgendaGroupProps): React.JSX.Element {
  const headingId = useId()
  return (
    <div role="group" aria-labelledby={headingId}>
      <div className="flex items-center gap-2 bg-muted/60 px-3 py-1 text-xs">
        <h3 id={headingId} className="font-medium">
          {title}
        </h3>
        <span className="text-muted-foreground tabular-nums">{count}</span>
      </div>
      {children}
    </div>
  )
}
