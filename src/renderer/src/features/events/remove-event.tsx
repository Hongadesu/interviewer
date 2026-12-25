import { useRef } from 'react'
import type { EventDetail } from '@shared/events'
import { useCancelEventMutation, useDeleteEventMutation } from '@/app/api'
import { getErrorMessage } from '@/lib/error-message'
import { useLastValue } from '@/lib/use-last-value'
import { EventRemovalDialog, type EventRemoval } from './event-removal-dialog'
import { getEventTitle } from './labels'

export interface RemoveEventProps {
  /** The action to confirm, or `null` when closed. */
  removal: EventRemoval | null
  event: EventDetail
  onClose: () => void
  onDeleted: () => void
  /** Receives focus after deleting, because the opening button is gone by then. */
  fallbackFocusRef: React.RefObject<HTMLElement | null>
}

export function RemoveEvent({
  removal,
  event,
  onClose,
  onDeleted,
  fallbackFocusRef
}: RemoveEventProps): React.JSX.Element {
  const [cancel, cancellation] = useCancelEventMutation()
  const [remove, deletion] = useDeleteEventMutation()
  const isDeleted = useRef(false)
  const shown = useLastValue(removal) ?? 'cancel'
  const { isLoading, error } = shown === 'cancel' ? cancellation : deletion

  function close(): void {
    cancellation.reset()
    deletion.reset()
    onClose()
  }

  async function handleConfirm(): Promise<void> {
    const key = { id: event.id, applicationId: event.applicationId }
    const result = await (shown === 'cancel' ? cancel(key) : remove(key))
    if (result.error) return
    isDeleted.current = shown === 'delete'
    close()
    if (isDeleted.current) onDeleted()
  }

  return (
    <EventRemovalDialog
      open={removal !== null}
      removal={shown}
      company={event.company}
      eventTitle={getEventTitle(event)}
      isPending={isLoading}
      error={getErrorMessage(error)}
      onConfirm={handleConfirm}
      onClose={close}
      finalFocus={() => (isDeleted.current && fallbackFocusRef.current) || true}
    />
  )
}
