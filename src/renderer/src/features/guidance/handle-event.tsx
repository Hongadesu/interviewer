import { useRef } from 'react'
import type { EventDetail } from '@shared/events'
import { useGetEventsQuery } from '@/app/api'
import { EditEvent } from '@/features/events/edit-event'
import { RecordResult } from '@/features/events/record-result'
import { RemoveEvent } from '@/features/events/remove-event'
import { useLastValue } from '@/lib/use-last-value'
import { useNow } from '@/lib/use-now'

export interface HandlingRequest {
  kind: 'record_result' | 'reschedule' | 'cancel'
  event: EventDetail
}

export interface HandleEventProps {
  /** The event to handle, or `null` when closed. */
  request: HandlingRequest | null
  onClose: () => void
}

export function HandleEvent({ request, onClose }: HandleEventProps): React.JSX.Element | null {
  const now = useNow()
  const { data: events = [] } = useGetEventsQuery()
  const event = useLastValue(request)?.event
  const noFallbackRef = useRef<HTMLElement>(null)

  if (!event) return null
  return (
    <div key={event.id} className="contents">
      <RecordResult open={request?.kind === 'record_result'} event={event} onClose={onClose} />
      <EditEvent
        open={request?.kind === 'reschedule'}
        event={event}
        events={events}
        now={now}
        onClose={onClose}
      />
      <RemoveEvent
        removal={request?.kind === 'cancel' ? 'cancel' : null}
        event={event}
        onClose={onClose}
        onDeleted={onClose}
        fallbackFocusRef={noFallbackRef}
      />
    </div>
  )
}
