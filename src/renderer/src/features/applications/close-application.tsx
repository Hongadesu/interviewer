import { useState } from 'react'
import type { ApplicationSummary, Outcome } from '@shared/applications'
import { getEventStatus } from '@shared/events'
import { useGetEventsQuery } from '@/app/api'
import { useLastValue } from '@/lib/use-last-value'
import { useNow } from '@/lib/use-now'
import { OutcomeDialog } from './outcome-dialog'
import { useMoveApplication } from './use-move-application'

export interface ClosingRequest {
  application: ApplicationSummary
  suggestedOutcome?: Outcome
  /** Position in the closed column; defaults to the top. */
  index?: number
}

export interface CloseApplicationProps {
  /** The application to close, or `null` when nothing is being closed. */
  request: ClosingRequest | null
  onClose: () => void
}

export function CloseApplication({ request, onClose }: CloseApplicationProps): React.JSX.Element {
  const now = useNow()
  const move = useMoveApplication()
  const { data: events = [] } = useGetEventsQuery()
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string>()
  const shown = useLastValue(request)
  // Saving cancels these events, which must not change the dialog while it closes.
  const [savedEvents, setSavedEvents] = useState<typeof events | null>(null)
  const upcomingEvents =
    savedEvents ??
    events.filter(
      (event) =>
        event.applicationId === shown?.application.id && getEventStatus(event, now) === 'upcoming'
    )

  // A new request must not start with the state of the previous one.
  const [previousRequest, setPreviousRequest] = useState(request)
  if (request !== previousRequest) {
    setPreviousRequest(request)
    if (request) {
      setError(undefined)
      setSavedEvents(null)
    }
  }

  async function handleConfirm(outcome: Outcome, cancelEventIds: number[]): Promise<void> {
    if (!request) return
    setIsSaving(true)
    setError(undefined)
    setSavedEvents(upcomingEvents)
    let hasFailed = false
    await move(request.application, { stage: 'closed', outcome }, request.index, {
      cancelEventIds,
      onError: (message) => {
        hasFailed = true
        setError(message)
        setSavedEvents(null)
      }
    })
    setIsSaving(false)
    if (!hasFailed) onClose()
  }

  return (
    <OutcomeDialog
      open={request !== null}
      company={shown?.application.company ?? ''}
      suggestedOutcome={shown?.suggestedOutcome}
      upcomingEvents={upcomingEvents}
      now={now}
      isSaving={isSaving}
      error={error}
      onConfirm={handleConfirm}
      onCancel={onClose}
    />
  )
}
