import { useCallback, useEffect, useRef, useState } from 'react'
import type { ApplicationDetail, ApplicationFields } from '@shared/applications'
import { getGuidance } from '@shared/guidance'
import {
  useGetApplicationQuery,
  useGetApplicationsQuery,
  useUpdateApplicationMutation
} from '@/app/api'
import { CreateEvent } from '@/features/events/create-event'
import { suggestStart, type EventFormDefaults } from '@/features/events/event-form-values'
import { OpenedEvent } from '@/features/events/opened-event'
import { DetailGuidance } from '@/features/guidance/detail-guidance'
import { useGuidanceActions } from '@/features/guidance/use-guidance-actions'
import { getErrorMessage } from '@/lib/error-message'
import { useFocusFallback } from '@/lib/use-focus-fallback'
import { useLastValue } from '@/lib/use-last-value'
import { useNow } from '@/lib/use-now'
import { ApplicationDetailForm } from './application-detail-form'
import { ApplicationDetailSheet } from './application-detail-sheet'
import { ApplicationDetailError, ApplicationDetailLoading } from './application-detail-status'
import { ApplicationDetailView } from './application-detail-view'
import { DeleteApplication } from './delete-application'
import { DiscardChangesDialog } from './discard-changes-dialog'
import { useOpenedDetail } from './use-opened-detail'

export function ApplicationDetailPanel(): React.JSX.Element {
  const { applicationId, eventId, open, close } = useOpenedDetail()
  const shownId = useLastValue(applicationId)
  const [shownEventId, setShownEventId] = useState(eventId)
  // Keeps the event visible while the panel slides out.
  if (applicationId !== null && eventId !== shownEventId) setShownEventId(eventId)
  const panelRef = useRef<HTMLDivElement>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [discardTarget, setDiscardTarget] = useState<'edit' | 'panel' | null>(null)

  function stopEditing(): void {
    setIsEditing(false)
    setIsDirty(false)
  }

  function closePanel(): void {
    stopEditing()
    close()
  }

  function leave(target: 'edit' | 'panel'): void {
    if (isSaving) return
    if (isDirty) setDiscardTarget(target)
    else if (target === 'panel') closePanel()
    else stopEditing()
  }

  return (
    <ApplicationDetailSheet
      ref={panelRef}
      open={applicationId !== null}
      onClose={() => leave('panel')}
    >
      {shownId !== null && (
        <PanelContent
          key={shownId}
          id={shownId}
          panelRef={panelRef}
          openedEventId={shownEventId}
          onOpenEvent={(next) => open(shownId, next)}
          onCloseEvent={() => open(shownId)}
          isEditing={isEditing}
          onEdit={() => setIsEditing(true)}
          onSaved={stopEditing}
          onCancelEdit={() => leave('edit')}
          onDirtyChange={setIsDirty}
          onSavingChange={setIsSaving}
          onDeleted={closePanel}
        />
      )}
      <DiscardChangesDialog
        open={discardTarget !== null}
        onKeepEditing={() => setDiscardTarget(null)}
        onDiscard={() => {
          setDiscardTarget(null)
          if (discardTarget === 'panel') closePanel()
          else stopEditing()
        }}
      />
    </ApplicationDetailSheet>
  )
}

interface PanelContentProps {
  id: number
  panelRef: React.RefObject<HTMLElement | null>
  openedEventId: number | null
  onOpenEvent: (id: number) => void
  onCloseEvent: () => void
  isEditing: boolean
  onEdit: () => void
  onSaved: () => void
  onCancelEdit: () => void
  onDirtyChange: (isDirty: boolean) => void
  onSavingChange: (isSaving: boolean) => void
  onDeleted: () => void
}

function PanelContent({
  id,
  panelRef,
  openedEventId,
  onOpenEvent,
  onCloseEvent,
  isEditing,
  onEdit,
  onDeleted,
  ...editorProps
}: PanelContentProps): React.JSX.Element {
  const { data: application, error, refetch } = useGetApplicationQuery(id)
  const now = useNow()
  const [newEvent, setNewEvent] = useState<EventFormDefaults | null>(null)
  const eventRef = useRef<HTMLDivElement>(null)
  const shouldRevealEvent = useRef(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const guidanceRef = useRef<HTMLDivElement>(null)
  const restoreFocus = useFocusFallback()
  const focusGuidance = useCallback(
    () => restoreFocus(() => guidanceRef.current ?? panelRef.current),
    [panelRef, restoreFocus]
  )
  const guidanceActions = useGuidanceActions(focusGuidance)

  // The timeline sits far below the event it opens.
  useEffect(() => {
    if (!shouldRevealEvent.current) return
    shouldRevealEvent.current = false
    reveal(eventRef.current)
  }, [openedEventId])

  function openEvent(eventId: number): void {
    if (eventId === openedEventId) {
      reveal(eventRef.current)
      return
    }
    shouldRevealEvent.current = true
    onOpenEvent(eventId)
  }

  if (!application) {
    return error ? (
      <ApplicationDetailError message={getErrorMessage(error)!} onRetry={refetch} />
    ) : (
      <ApplicationDetailLoading />
    )
  }
  if (isEditing) return <DetailEditor application={application} {...editorProps} />

  const openedEvent = application.events.find((event) => event.id === openedEventId)
  const guidance = getGuidance(application, application.events, now)
  // The opened event already offers the same actions.
  const isHandledBelow =
    guidance?.reason.kind === 'event_passed' && guidance.reason.event.id === openedEvent?.id

  return (
    <>
      <ApplicationDetailView
        application={application}
        now={now}
        openedEventId={openedEvent?.id}
        guidanceSection={
          guidance && (
            <div ref={guidanceRef} tabIndex={-1} className="outline-none">
              <DetailGuidance
                guidance={isHandledBelow ? { ...guidance, actions: [] } : guidance}
                now={now}
                isPending={guidanceActions.pendingId !== null}
                onAction={(action) => guidanceActions.run(application, action)}
              />
            </div>
          )
        }
        eventSection={
          openedEvent && (
            <div
              ref={eventRef}
              tabIndex={-1}
              className="flex scroll-mt-4 flex-col gap-6 outline-none"
            >
              <OpenedEvent
                key={openedEvent.id}
                event={openedEvent}
                applicationEvents={application.events}
                now={now}
                onDeleted={onCloseEvent}
                onStatusChange={() => eventRef.current?.focus({ preventScroll: true })}
                panelRef={panelRef}
              />
            </div>
          )
        }
        onOpenEvent={openEvent}
        onAddEvent={() => setNewEvent({ startsAt: suggestStart(new Date()), applicationId: id })}
        onEdit={onEdit}
        onDelete={() => setIsDeleteOpen(true)}
      />
      {guidanceActions.dialogs}
      <CreateEvent defaults={newEvent} onClose={() => setNewEvent(null)} />
      <DeleteApplication
        application={isDeleteOpen ? application : null}
        onClose={() => setIsDeleteOpen(false)}
        onDeleted={onDeleted}
      />
    </>
  )
}

function reveal(element: HTMLElement | null): void {
  element?.focus({ preventScroll: true })
  element?.scrollIntoView({ block: 'start' })
}

interface DetailEditorProps extends Pick<
  PanelContentProps,
  'onSaved' | 'onCancelEdit' | 'onDirtyChange' | 'onSavingChange'
> {
  application: ApplicationDetail
}

function DetailEditor({
  application,
  onSaved,
  onCancelEdit,
  onDirtyChange,
  onSavingChange
}: DetailEditorProps): React.JSX.Element {
  const { data: applications = [] } = useGetApplicationsQuery()
  const [update, { isLoading, error }] = useUpdateApplicationMutation()

  async function handleSubmit(changes: ApplicationFields): Promise<void> {
    onSavingChange(true)
    const result = await update({ id: application.id, changes })
    onSavingChange(false)
    if (!result.error) onSaved()
  }

  return (
    <ApplicationDetailForm
      initialValues={application}
      companySuggestions={[...new Set(applications.map(({ company }) => company))]}
      isSaving={isLoading}
      saveError={getErrorMessage(error)}
      onSubmit={handleSubmit}
      onCancel={onCancelEdit}
      onDirtyChange={onDirtyChange}
    />
  )
}
