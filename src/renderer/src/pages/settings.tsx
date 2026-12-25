import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import type { RestorePreview } from '@shared/backup'
import {
  useChooseBackupMutation,
  useExportBackupMutation,
  useHasRestorePointQuery,
  useOpenRestorePointsMutation,
  useRestoreBackupMutation
} from '@/app/api'
import { focusMain } from '@/components/focus-main'
import { DataSection } from '@/features/settings/data-section'
import { RestoreBackupDialog } from '@/features/settings/restore-backup-dialog'
import { getErrorMessage } from '@/lib/error-message'
import { useLastValue } from '@/lib/use-last-value'

export function SettingsPage(): React.JSX.Element {
  const navigate = useNavigate()
  const { data: hasRestorePoint = false } = useHasRestorePointQuery()
  const [exportBackup, exporting] = useExportBackupMutation()
  const [chooseBackup, choosing] = useChooseBackupMutation()
  const [restoreBackup, restoring] = useRestoreBackupMutation()
  const [openRestorePoints] = useOpenRestorePointsMutation()
  const [preview, setPreview] = useState<RestorePreview | null>(null)
  const shownPreview = useLastValue(preview)

  async function handleExport(): Promise<void> {
    choosing.reset()
    const { data: isSaved } = await exportBackup()
    if (isSaved) toast.success('已匯出備份')
  }

  async function handleChoose(): Promise<void> {
    exporting.reset()
    restoring.reset()
    const { data } = await chooseBackup()
    if (data) setPreview(data)
  }

  async function handleRestore(): Promise<void> {
    const { error } = await restoreBackup()
    if (error) return
    // Undoing an earlier change must not touch the restored data.
    toast.dismiss()
    await navigate('/')
    focusMain()
    toast.success('已從備份還原')
  }

  async function handleOpenRestorePoints(): Promise<void> {
    const { error } = await openRestorePoints()
    if (error) toast.error(getErrorMessage(error))
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 p-6">
      <h1 className="text-xl font-semibold">設定</h1>
      <DataSection
        isExporting={exporting.isLoading}
        isChoosing={choosing.isLoading}
        exportError={getErrorMessage(exporting.error)}
        chooseError={getErrorMessage(choosing.error)}
        hasRestorePoint={hasRestorePoint}
        onExport={handleExport}
        onChoose={handleChoose}
        onOpenRestorePoints={handleOpenRestorePoints}
      />
      {shownPreview && (
        <RestoreBackupDialog
          open={preview !== null}
          preview={shownPreview}
          isRestoring={restoring.isLoading}
          error={getErrorMessage(restoring.error)}
          onConfirm={handleRestore}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  )
}
