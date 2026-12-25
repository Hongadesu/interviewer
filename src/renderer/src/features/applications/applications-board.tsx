import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { STAGES, type ApplicationSummary, type Stage } from '@shared/applications'
import { findNextEvent, type EventSummary } from '@shared/events'
import { useGetEventsQuery } from '@/app/api'
import { CreateEvent } from '@/features/events/create-event'
import { suggestStart, type EventFormDefaults } from '@/features/events/event-form-values'
import { useNow } from '@/lib/use-now'
import { useLastValue } from '@/lib/use-last-value'
import { ApplicationCardMenu } from './application-card-menu'
import { BoardToolbar } from './board-toolbar'
import { DeleteApplication } from './delete-application'
import { DraggableCard } from './draggable-card'
import { DroppableColumn, type DroppableColumnProps } from './droppable-column'
import { OutcomeDialog } from './outcome-dialog'
import { useMoveApplication } from './use-move-application'

export interface ApplicationsBoardProps {
  applications: ApplicationSummary[]
  onOpen: (id: number) => void
  onCreate: () => void
}

interface PendingClose {
  application: ApplicationSummary
  index?: number
}

export function ApplicationsBoard({
  applications,
  onOpen,
  onCreate
}: ApplicationsBoardProps): React.JSX.Element {
  const now = useNow()
  const move = useMoveApplication()
  const { data: events } = useGetEventsQuery()
  const [keyword, setKeyword] = useState('')
  const [isClosedCollapsed, setIsClosedCollapsed] = useState(false)
  const [pendingClose, setPendingClose] = useState<PendingClose | null>(null)
  const [deleting, setDeleting] = useState<ApplicationSummary | null>(null)
  const [newEvent, setNewEvent] = useState<EventFormDefaults | null>(null)
  const closing = useLastValue(pendingClose)
  const { containerRef, focusAfterMove } = useFocusAfterMove(applications)

  const isFiltering = keyword.trim() !== ''
  const columns = useMemo(() => groupByStage(applications, keyword), [applications, keyword])
  const eventsByApplication = useMemo(() => groupByApplication(events), [events])
  const hasClosedMatches =
    isFiltering && columns.some(({ stage, items }) => stage === 'closed' && items.length > 0)
  const matchCount = columns.reduce((total, { items }) => total + items.length, 0)

  const moveToStage = useCallback(
    (application: ApplicationSummary, stage: Stage, index?: number) => {
      if (stage !== 'closed') void move(application, { stage }, index)
      else if (application.outcome) {
        void move(application, { stage, outcome: application.outcome }, index)
      } else setPendingClose({ application, index })
    },
    [move]
  )

  const dropHandlers = useMemo(
    () =>
      Object.fromEntries(
        STAGES.map((stage) => [
          stage,
          (application: ApplicationSummary, index?: number) =>
            moveToStage(application, stage, index)
        ])
      ) as Record<Stage, DroppableColumnProps['onDropApplication']>,
    [moveToStage]
  )

  function moveWithMenu(application: ApplicationSummary, stage: Stage): void {
    if (stage !== 'closed') focusAfterMove(application.id)
    moveToStage(application, stage)
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <BoardToolbar
        keyword={keyword}
        matchCount={matchCount}
        onKeywordChange={setKeyword}
        onCreate={onCreate}
      />
      {/* The offset padding keeps the drop highlight from being clipped. */}
      <div ref={containerRef} className="-m-1 flex min-h-0 flex-1 gap-3 overflow-x-auto p-1">
        {columns.map(({ stage, items }) => (
          <DroppableColumn
            key={stage}
            stage={stage}
            applications={items}
            canReorder={!isFiltering}
            emptyMessage={isFiltering ? '無符合結果' : undefined}
            {...(stage === 'closed' && {
              // Search results must stay visible, so the column cannot be collapsed meanwhile.
              isCollapsed: isClosedCollapsed && !hasClosedMatches,
              onCollapsedChange: hasClosedMatches ? undefined : setIsClosedCollapsed
            })}
            onDropApplication={dropHandlers[stage]}
            renderCard={(application, index, dropEdge) => {
              const reorder = (target: number) => () => moveToStage(application, stage, target)
              return (
                <DraggableCard
                  key={application.id}
                  application={application}
                  now={now}
                  nextEvent={
                    stage === 'closed'
                      ? undefined
                      : findNextEvent(eventsByApplication.get(application.id) ?? [], now)
                  }
                  dropEdge={dropEdge}
                  onOpen={() => onOpen(application.id)}
                  menu={
                    <ApplicationCardMenu
                      company={application.company}
                      stage={stage}
                      onMoveToStage={(target) => moveWithMenu(application, target)}
                      onAddEvent={() =>
                        setNewEvent({
                          startsAt: suggestStart(new Date()),
                          applicationId: application.id
                        })
                      }
                      onDelete={() => setDeleting(application)}
                      onMoveUp={!isFiltering && index > 0 ? reorder(index - 1) : undefined}
                      onMoveDown={
                        !isFiltering && index < items.length - 1 ? reorder(index + 1) : undefined
                      }
                    />
                  }
                />
              )
            }}
          />
        ))}
      </div>
      <OutcomeDialog
        open={pendingClose !== null}
        company={closing?.application.company ?? ''}
        onConfirm={(outcome) => {
          if (!pendingClose) return
          setPendingClose(null)
          void move(pendingClose.application, { stage: 'closed', outcome }, pendingClose.index)
        }}
        onCancel={() => setPendingClose(null)}
      />
      <CreateEvent defaults={newEvent} onClose={() => setNewEvent(null)} />
      <DeleteApplication application={deleting} onClose={() => setDeleting(null)} />
    </div>
  )
}

function groupByStage(
  applications: ApplicationSummary[],
  keyword: string
): { stage: Stage; items: ApplicationSummary[] }[] {
  const query = keyword.trim().toLowerCase()
  const matches = applications.filter(({ company, title }) =>
    [company, title].some((text) => text.toLowerCase().includes(query))
  )
  return STAGES.map((stage) => ({ stage, items: matches.filter((item) => item.stage === stage) }))
}

function groupByApplication(events: EventSummary[] = []): Map<number, EventSummary[]> {
  const groups = new Map<number, EventSummary[]>()
  for (const event of events) {
    const group = groups.get(event.applicationId)
    if (group) group.push(event)
    else groups.set(event.applicationId, [event])
  }
  return groups
}

/** Moving a card remounts it in another column, which would otherwise drop keyboard focus. */
function useFocusAfterMove(applications: ApplicationSummary[]): {
  containerRef: React.RefObject<HTMLDivElement | null>
  focusAfterMove: (id: number) => void
} {
  const containerRef = useRef<HTMLDivElement>(null)
  const movedId = useRef<number | null>(null)

  useEffect(() => {
    if (movedId.current === null) return
    containerRef.current
      ?.querySelector<HTMLElement>(`[data-application-id="${movedId.current}"] button`)
      ?.focus()
    movedId.current = null
  }, [applications])

  return { containerRef, focusAfterMove: (id) => (movedId.current = id) }
}
