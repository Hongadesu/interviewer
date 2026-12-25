import { useState } from 'react'
import { toast } from 'sonner'
import { findConflicts, type EventDetail } from '@shared/events'
import { useCompleteEventMutation, useGetEventsQuery, useReopenEventMutation } from '@/app/api'
import { getErrorMessage } from '@/lib/error-message'
import { EditEvent } from './edit-event'
import { EventDetailCard } from './event-detail-card'
import type { EventRemoval } from './event-removal-dialog'
import { PreviousInterviews } from './previous-interviews'
import { RecordResult } from './record-result'
import { RemoveEvent } from './remove-event'
import { getRescheduleToastId } from './show-reschedule-toast'
import { useExportEvents } from './use-export-events'

export interface OpenedEventProps {
  event: EventDetail
  /** Every event of the same application. */
  applicationEvents: EventDetail[]
  now: Date
  onDeleted: () => void
  /** Called after completing or restoring, when the used control may be gone. */
  onStatusChange: () => void
  panelRef: React.RefObject<HTMLElement | null>
}

export function OpenedEvent({
  event,
  applicationEvents,
  now,
  onDeleted,
  onStatusChange,
  panelRef
}: OpenedEventProps): React.JSX.Element {
  const { data: events = [] } = useGetEventsQuery()
  const [complete, { isLoading: isCompleting }] = useCompleteEventMutation()
  const [reopen, { isLoading: isReopening }] = useReopenEventMutation()
  const { isExporting, exportEvents } = useExportEvents()
  const [dialog, setDialog] = useState<'edit' | 'result' | EventRemoval | null>(null)

  function openDialog(next: typeof dialog): void {
    // Undoing an earlier drag must not overwrite what is changed here.
    toast.dismiss(getRescheduleToastId(event.id))
    setDialog(next)
  }

  const closeDialog = (): void => setDialog(null)

  async function run(change: typeof complete | typeof reopen): Promise<void> {
    toast.dismiss(getRescheduleToastId(event.id))
    const { error } = await change({ id: event.id, applicationId: event.applicationId })
    if (error) toast.error(getErrorMessage(error))
    onStatusChange()
  }

  return (
    <>
      <EventDetailCard
        event={event}
        now={now}
        conflicts={findConflicts(event, events)}
        isPending={isCompleting || isReopening || isExporting}
        onEdit={() => openDialog('edit')}
        onRecordResult={() => openDialog('result')}
        onComplete={() => run(complete)}
        onReopen={() => run(reopen)}
        onCancel={() => openDialog('cancel')}
        onDelete={() => openDialog('delete')}
        onExport={() => exportEvents([event])}
      />
      {event.type === 'interview' && (
        <PreviousInterviews current={event} events={applicationEvents} />
      )}
      <EditEvent
        open={dialog === 'edit'}
        event={event}
        events={events}
        now={now}
        onClose={closeDialog}
      />
      <RecordResult open={dialog === 'result'} event={event} onClose={closeDialog} />
      <RemoveEvent
        removal={dialog === 'cancel' || dialog === 'delete' ? dialog : null}
        event={event}
        onClose={closeDialog}
        onDeleted={onDeleted}
        fallbackFocusRef={panelRef}
      />
    </>
  )
}
