import { toast } from 'sonner'
import type { CreateEventInput, EventDetail } from '@shared/events'
import { useCreateEventMutation, useGetApplicationsQuery, useGetEventsQuery } from '@/app/api'
import { getErrorMessage } from '@/lib/error-message'
import { useLastValue } from '@/lib/use-last-value'
import { CreateEventDialog } from './create-event-dialog'
import type { EventFormDefaults } from './event-form-values'
import { useDiscardGuard } from './use-discard-guard'

export interface CreateEventProps {
  /** The values to start with, or `null` when closed. */
  defaults: EventFormDefaults | null
  onClose: () => void
  onCreated?: (event: EventDetail) => void
}

export function CreateEvent({
  defaults,
  onClose,
  onCreated
}: CreateEventProps): React.JSX.Element | null {
  const { data: applications = [], isLoading: isLoadingApplications } = useGetApplicationsQuery()
  const { data: events = [] } = useGetEventsQuery()
  const [create, { isLoading, error, reset }] = useCreateEventMutation()
  const shown = useLastValue(defaults)
  const guard = useDiscardGuard(() => {
    reset()
    onClose()
  })

  async function handleSubmit(input: CreateEventInput): Promise<void> {
    const { data } = await create(input)
    if (!data) return
    guard.close()
    onCreated?.(data)
    toast.success(`已新增 ${data.company} 的行程`)
  }

  if (!shown) return null
  return (
    <CreateEventDialog
      // The preselected application can only be shown once it is loaded.
      open={defaults !== null && !isLoadingApplications}
      defaults={shown}
      applications={applications}
      events={events}
      isSaving={isLoading}
      saveError={getErrorMessage(error)}
      onSubmit={handleSubmit}
      onClose={guard.requestClose}
      onDirtyChange={guard.onDirtyChange}
    >
      {guard.confirmation}
    </CreateEventDialog>
  )
}
