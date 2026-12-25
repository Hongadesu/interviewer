import type { EventDetail, EventSummary, UpdateEventInput } from '@shared/events'
import { useUpdateEventMutation } from '@/app/api'
import { getErrorMessage } from '@/lib/error-message'
import { EditEventDialog } from './edit-event-dialog'
import { useDiscardGuard } from './use-discard-guard'

export interface EditEventProps {
  open: boolean
  event: EventDetail
  events: EventSummary[]
  now: Date
  onClose: () => void
}

export function EditEvent({
  open,
  event,
  events,
  now,
  onClose
}: EditEventProps): React.JSX.Element {
  const [update, { isLoading, error, reset }] = useUpdateEventMutation()
  const guard = useDiscardGuard(() => {
    reset()
    onClose()
  })

  async function handleSubmit(changes: UpdateEventInput): Promise<void> {
    const result = await update({ id: event.id, applicationId: event.applicationId, changes })
    if (!result.error) guard.close()
  }

  return (
    <EditEventDialog
      open={open}
      event={event}
      events={events}
      now={now}
      isSaving={isLoading}
      saveError={getErrorMessage(error)}
      onSubmit={handleSubmit}
      onClose={guard.requestClose}
      onDirtyChange={guard.onDirtyChange}
    >
      {guard.confirmation}
    </EditEventDialog>
  )
}
