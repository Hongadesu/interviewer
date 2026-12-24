import { useState } from 'react'
import type { ApplicationDetail, ApplicationFields } from '@shared/applications'
import {
  useGetApplicationQuery,
  useGetApplicationsQuery,
  useUpdateApplicationMutation
} from '@/app/api'
import { getErrorMessage } from '@/lib/error-message'
import { useLastValue } from '@/lib/use-last-value'
import { useNow } from '@/lib/use-now'
import { ApplicationDetailForm } from './application-detail-form'
import { ApplicationDetailSheet } from './application-detail-sheet'
import { ApplicationDetailError, ApplicationDetailLoading } from './application-detail-status'
import { ApplicationDetailView } from './application-detail-view'
import { DeleteApplication } from './delete-application'
import { DiscardChangesDialog } from './discard-changes-dialog'
import { useOpenedApplication } from './use-opened-application'

export function ApplicationDetailPanel(): React.JSX.Element {
  const [openedId, open] = useOpenedApplication()
  const shownId = useLastValue(openedId)
  const [isEditing, setIsEditing] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [discardTarget, setDiscardTarget] = useState<'edit' | 'panel' | null>(null)

  function stopEditing(): void {
    setIsEditing(false)
    setIsDirty(false)
  }

  function closePanel(): void {
    stopEditing()
    open(null)
  }

  function leave(target: 'edit' | 'panel'): void {
    if (isSaving) return
    if (isDirty) setDiscardTarget(target)
    else if (target === 'panel') closePanel()
    else stopEditing()
  }

  return (
    <ApplicationDetailSheet open={openedId !== null} onClose={() => leave('panel')}>
      {shownId !== null && (
        <PanelContent
          key={shownId}
          id={shownId}
          isEditing={isEditing}
          onEdit={() => setIsEditing(true)}
          onSaved={stopEditing}
          onCancelEdit={() => leave('edit')}
          onDirtyChange={setIsDirty}
          onSavingChange={setIsSaving}
          onDeleted={closePanel}
        />
      )}
      <DiscardChangesDialog
        open={discardTarget !== null}
        onKeepEditing={() => setDiscardTarget(null)}
        onDiscard={() => {
          setDiscardTarget(null)
          if (discardTarget === 'panel') closePanel()
          else stopEditing()
        }}
      />
    </ApplicationDetailSheet>
  )
}

interface PanelContentProps {
  id: number
  isEditing: boolean
  onEdit: () => void
  onSaved: () => void
  onCancelEdit: () => void
  onDirtyChange: (isDirty: boolean) => void
  onSavingChange: (isSaving: boolean) => void
  onDeleted: () => void
}

function PanelContent({
  id,
  isEditing,
  onEdit,
  onDeleted,
  ...editorProps
}: PanelContentProps): React.JSX.Element {
  const { data: application, error, refetch } = useGetApplicationQuery(id)
  const now = useNow()
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (!application) {
    return error ? (
      <ApplicationDetailError message={getErrorMessage(error)!} onRetry={refetch} />
    ) : (
      <ApplicationDetailLoading />
    )
  }
  if (isEditing) return <DetailEditor application={application} {...editorProps} />

  return (
    <>
      <ApplicationDetailView
        application={application}
        now={now}
        onEdit={onEdit}
        onDelete={() => setIsDeleteOpen(true)}
      />
      <DeleteApplication
        application={isDeleteOpen ? application : null}
        onClose={() => setIsDeleteOpen(false)}
        onDeleted={onDeleted}
      />
    </>
  )
}

interface DetailEditorProps extends Pick<
  PanelContentProps,
  'onSaved' | 'onCancelEdit' | 'onDirtyChange' | 'onSavingChange'
> {
  application: ApplicationDetail
}

function DetailEditor({
  application,
  onSaved,
  onCancelEdit,
  onDirtyChange,
  onSavingChange
}: DetailEditorProps): React.JSX.Element {
  const { data: applications = [] } = useGetApplicationsQuery()
  const [update, { isLoading, error }] = useUpdateApplicationMutation()

  async function handleSubmit(changes: ApplicationFields): Promise<void> {
    onSavingChange(true)
    const result = await update({ id: application.id, changes })
    onSavingChange(false)
    if (!result.error) onSaved()
  }

  return (
    <ApplicationDetailForm
      initialValues={application}
      companySuggestions={[...new Set(applications.map(({ company }) => company))]}
      isSaving={isLoading}
      saveError={getErrorMessage(error)}
      onSubmit={handleSubmit}
      onCancel={onCancelEdit}
      onDirtyChange={onDirtyChange}
    />
  )
}
