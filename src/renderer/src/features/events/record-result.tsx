import type { EventDetail, RecordResultInput } from '@shared/events'
import { useRecordInterviewResultMutation } from '@/app/api'
import { getErrorMessage } from '@/lib/error-message'
import { RecordResultDialog } from './record-result-dialog'
import { useDiscardGuard } from './use-discard-guard'

export interface RecordResultProps {
  open: boolean
  event: EventDetail
  onClose: () => void
}

export function RecordResult({ open, event, onClose }: RecordResultProps): React.JSX.Element {
  const [record, { isLoading, error, reset }] = useRecordInterviewResultMutation()
  const guard = useDiscardGuard(() => {
    reset()
    onClose()
  })

  async function handleSubmit(input: RecordResultInput): Promise<void> {
    const result = await record({ id: event.id, applicationId: event.applicationId, ...input })
    if (!result.error) guard.close()
  }

  return (
    <RecordResultDialog
      open={open}
      event={event}
      isSaving={isLoading}
      saveError={getErrorMessage(error)}
      onSubmit={handleSubmit}
      onClose={guard.requestClose}
      onDirtyChange={guard.onDirtyChange}
    >
      {guard.confirmation}
    </RecordResultDialog>
  )
}
