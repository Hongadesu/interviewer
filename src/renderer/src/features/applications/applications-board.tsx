import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { STAGES, type ApplicationSummary, type Stage } from '@shared/applications'
import { findNextEvent, type EventSummary } from '@shared/events'
import { ACTION_STATUSES, getGuidance, type ActionStatus, type Guidance } from '@shared/guidance'
import { useGetEventsQuery } from '@/app/api'
import { CreateEvent } from '@/features/events/create-event'
import { suggestStart, type EventFormDefaults } from '@/features/events/event-form-values'
import { useGuidanceActions } from '@/features/guidance/use-guidance-actions'
import { useStatusFilter } from '@/features/guidance/use-status-filter'
import { useFocusFallback } from '@/lib/use-focus-fallback'
import { useNow } from '@/lib/use-now'
import { ApplicationCardMenu } from './application-card-menu'
import { BoardToolbar } from './board-toolbar'
import { CloseApplication, type ClosingRequest } from './close-application'
import { DeleteApplication } from './delete-application'
import { DraggableCard } from './draggable-card'
import { DroppableColumn, type DroppableColumnProps } from './droppable-column'
import { useMoveApplication } from './use-move-application'

export interface ApplicationsBoardProps {
  applications: ApplicationSummary[]
  onOpen: (id: number) => void
  onCreate: () => void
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
  const [pendingClose, setPendingClose] = useState<ClosingRequest | null>(null)
  const [deleting, setDeleting] = useState<ApplicationSummary | null>(null)
  const [newEvent, setNewEvent] = useState<EventFormDefaults | null>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const { containerRef, focusAfterMove } = useFocusAfterMove(applications)

  const [selectedStatus, setStatus] = useStatusFilter()
  const restoreFocus = useFocusFallback()
  const focusCard = useCallback(
    (id: number) =>
      restoreFocus(
        () =>
          findCardButton(containerRef.current, id) ??
          // The card no longer matches the filter.
          toolbarRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
      ),
    [containerRef, restoreFocus]
  )
  const guidanceActions = useGuidanceActions(focusCard)

  const eventsByApplication = useMemo(() => groupByApplication(events), [events])
  // Without the events, a status would be misleading.
  const guidances = useMemo(
    () => events && deriveGuidances(applications, eventsByApplication, now),
    [applications, events, eventsByApplication, now]
  )
  const status = guidances ? selectedStatus : null
  const isFiltering = keyword.trim() !== '' || status !== null
  const matches = useMemo(() => filterByKeyword(applications, keyword), [applications, keyword])
  const statusCounts = useMemo(
    () => guidances && countStatuses(matches, guidances),
    [matches, guidances]
  )
  const columns = useMemo(
    () =>
      groupByStage(
        status ? matches.filter(({ id }) => guidances?.get(id)?.status === status) : matches
      ),
    [matches, guidances, status]
  )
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
      <div ref={toolbarRef}>
        <BoardToolbar
          keyword={keyword}
          matchCount={matchCount}
          status={status}
          statusCounts={statusCounts}
          onKeywordChange={setKeyword}
          onStatusChange={setStatus}
          onCreate={onCreate}
        />
      </div>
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
              const guidance = guidances?.get(application.id)
              return (
                <DraggableCard
                  key={application.id}
                  application={application}
                  now={now}
                  nextEvent={
                    stage === 'closed'
                      ? guidance && 'event' in guidance.reason
                        ? guidance.reason.event
                        : undefined
                      : findNextEvent(eventsByApplication.get(application.id) ?? [], now)
                  }
                  guidance={guidance}
                  isGuidancePending={guidanceActions.pendingId === application.id}
                  onGuidanceAction={(action) => guidanceActions.run(application, action)}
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
      <CloseApplication
        request={pendingClose}
        onClose={() => {
          if (pendingClose) focusCard(pendingClose.application.id)
          setPendingClose(null)
        }}
      />
      {guidanceActions.dialogs}
      <CreateEvent defaults={newEvent} onClose={() => setNewEvent(null)} />
      <DeleteApplication application={deleting} onClose={() => setDeleting(null)} />
    </div>
  )
}

function filterByKeyword(
  applications: ApplicationSummary[],
  keyword: string
): ApplicationSummary[] {
  const query = keyword.trim().toLowerCase()
  return applications.filter(({ company, title }) =>
    [company, title].some((text) => text.toLowerCase().includes(query))
  )
}

function groupByStage(
  applications: ApplicationSummary[]
): { stage: Stage; items: ApplicationSummary[] }[] {
  return STAGES.map((stage) => ({
    stage,
    items: applications.filter((item) => item.stage === stage)
  }))
}

function deriveGuidances(
  applications: ApplicationSummary[],
  eventsByApplication: Map<number, EventSummary[]>,
  now: Date
): Map<number, Guidance> {
  const guidances = new Map<number, Guidance>()
  for (const application of applications) {
    const guidance = getGuidance(application, eventsByApplication.get(application.id) ?? [], now)
    if (guidance) guidances.set(application.id, guidance)
  }
  return guidances
}

function countStatuses(
  applications: ApplicationSummary[],
  guidances: Map<number, Guidance>
): Record<ActionStatus, number> {
  const counts = Object.fromEntries(ACTION_STATUSES.map((status) => [status, 0])) as Record<
    ActionStatus,
    number
  >
  for (const { id } of applications) {
    const guidance = guidances.get(id)
    if (guidance?.status) counts[guidance.status] += 1
  }
  return counts
}

function findCardButton(container: HTMLElement | null, id: number): HTMLElement | null {
  return container?.querySelector<HTMLElement>(`[data-application-id="${id}"] button`) ?? null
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
    findCardButton(containerRef.current, movedId.current)?.focus()
    movedId.current = null
  }, [applications])

  return { containerRef, focusAfterMove: (id) => (movedId.current = id) }
}
