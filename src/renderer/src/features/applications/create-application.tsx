import { toast } from 'sonner'
import type { CreateApplicationInput } from '@shared/applications'
import { useCreateApplicationMutation, useGetApplicationsQuery } from '@/app/api'
import { getErrorMessage } from '@/lib/error-message'
import { useNow } from '@/lib/use-now'
import { CreateApplicationDialog } from './create-application-dialog'

export interface CreateApplicationProps {
  open: boolean
  onClose: () => void
}

export function CreateApplication({ open, onClose }: CreateApplicationProps): React.JSX.Element {
  const now = useNow()
  const { data: applications = [] } = useGetApplicationsQuery()
  const [create, { isLoading, error, reset }] = useCreateApplicationMutation()

  function close(): void {
    reset()
    onClose()
  }

  async function handleSubmit(input: CreateApplicationInput): Promise<void> {
    const { data } = await create(input)
    if (!data) return
    close()
    toast.success(`已新增 ${data.company}`)
  }

  return (
    <CreateApplicationDialog
      open={open}
      existingApplications={applications}
      now={now}
      isSaving={isLoading}
      saveError={getErrorMessage(error)}
      onSubmit={handleSubmit}
      onClose={close}
    />
  )
}
