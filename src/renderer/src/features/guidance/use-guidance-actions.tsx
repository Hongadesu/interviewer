import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import type { ApplicationSummary } from '@shared/applications'
import type { GuidanceAction } from '@shared/guidance'
import { useCompleteEventMutation, useLazyGetApplicationQuery } from '@/app/api'
import { CloseApplication, type ClosingRequest } from '@/features/applications/close-application'
import { useMoveApplication } from '@/features/applications/use-move-application'
import { CreateEvent } from '@/features/events/create-event'
import { suggestStartOn, type EventFormDefaults } from '@/features/events/event-form-values'
import { getRescheduleToastId } from '@/features/events/show-reschedule-toast'
import { getErrorMessage } from '@/lib/error-message'
import { HandleEvent, type HandlingRequest } from './handle-event'

export interface GuidanceActions {
  run: (application: ApplicationSummary, action: GuidanceAction) => void
  /** The application whose action is in progress without a dialog. */
  pendingId: number | null
  /** Must be rendered for the actions that need further input. */
  dialogs: React.ReactNode
}

/** Connects the suggested actions to the existing operations. */
export function useGuidanceActions(
  /** Called when an action has finished or its dialog has closed. */
  onSettled: (applicationId: number) => void
): GuidanceActions {
  const move = useMoveApplication()
  const [complete] = useCompleteEventMutation()
  const [loadApplication] = useLazyGetApplicationQuery()
  const [pendingId, setPendingId] = useState<number | null>(null)
  const [newEvent, setNewEvent] = useState<EventFormDefaults | null>(null)
  const [closing, setClosing] = useState<ClosingRequest | null>(null)
  const [handling, setHandling] = useState<HandlingRequest | null>(null)
  const [activeId, setActiveId] = useState<number | null>(null)

  const closeDialog = useCallback(() => {
    setNewEvent(null)
    setClosing(null)
    setHandling(null)
    if (activeId !== null) onSettled(activeId)
  }, [activeId, onSettled])

  async function save(applicationId: number, change: () => Promise<unknown>): Promise<void> {
    setPendingId(applicationId)
    await change()
    setPendingId(null)
    onSettled(applicationId)
  }

  async function completeEvent(applicationId: number, id: number): Promise<void> {
    const { error } = await complete({ id, applicationId })
    if (error) toast.error(getErrorMessage(error))
  }

  /** The board only has summaries, while the dialogs also need the notes. */
  async function openEventDialog(
    applicationId: number,
    kind: HandlingRequest['kind'],
    eventId: number
  ): Promise<void> {
    setPendingId(applicationId)
    const { data, error } = await loadApplication(applicationId)
    setPendingId(null)
    const event = data?.events.find(({ id }) => id === eventId)
    if (event) setHandling({ kind, event })
    else toast.error(getErrorMessage(error) ?? '找不到這個行程')
  }

  function run(application: ApplicationSummary, action: GuidanceAction): void {
    const applicationId = application.id
    setActiveId(applicationId)
    // Undoing an earlier drag must not overwrite what is changed here.
    if ('eventId' in action) toast.dismiss(getRescheduleToastId(action.eventId))

    switch (action.kind) {
      case 'move':
        void save(applicationId, () => move(application, { stage: action.stage }))
        break
      case 'complete':
        void save(applicationId, () => completeEvent(applicationId, action.eventId))
        break
      case 'close':
        setClosing({ application, suggestedOutcome: action.suggestedOutcome })
        break
      case 'create_event':
        setNewEvent({
          type: action.type,
          startsAt: suggestStartOn(addDays(new Date(), action.daysFromNow ?? 1)),
          applicationId
        })
        break
      default:
        void openEventDialog(applicationId, action.kind, action.eventId)
    }
  }

  return {
    run,
    pendingId,
    dialogs: (
      <>
        <CreateEvent defaults={newEvent} onClose={closeDialog} />
        <CloseApplication request={closing} onClose={closeDialog} />
        <HandleEvent request={handling} onClose={closeDialog} />
      </>
    )
  }
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}
