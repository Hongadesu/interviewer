import { toast } from 'sonner'
import type { ApplicationSummary } from '@shared/applications'
import { useDeleteApplicationMutation, useGetEventsQuery } from '@/app/api'
import { getErrorMessage } from '@/lib/error-message'
import { useLastValue } from '@/lib/use-last-value'
import { DeleteApplicationDialog } from './delete-application-dialog'
import { getMoveToastId } from './show-move-toast'

export interface DeleteApplicationProps {
  /** The application to confirm deletion for, or `null` when closed. */
  application: Pick<ApplicationSummary, 'id' | 'company' | 'title'> | null
  onClose: () => void
  onDeleted?: () => void
}

export function DeleteApplication({
  application,
  onClose,
  onDeleted
}: DeleteApplicationProps): React.JSX.Element {
  const [remove, { isLoading, error, reset }] = useDeleteApplicationMutation()
  const { data: events = [] } = useGetEventsQuery()
  const shown = useLastValue(application)

  async function handleConfirm(): Promise<void> {
    if (!application) return
    const result = await remove(application.id)
    if (result.error) return
    toast.dismiss(getMoveToastId(application.id))
    onClose()
    onDeleted?.()
  }

  return (
    <DeleteApplicationDialog
      open={application !== null}
      company={shown?.company ?? ''}
      title={shown?.title ?? ''}
      eventCount={events.filter(({ applicationId }) => applicationId === shown?.id).length}
      isDeleting={isLoading}
      deleteError={getErrorMessage(error)}
      onConfirm={handleConfirm}
      onCancel={() => {
        reset()
        onClose()
      }}
    />
  )
}
