import { TriangleAlertIcon } from 'lucide-react'
import type { BackupCounts, RestorePreview } from '@shared/backup'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { FieldError } from '@/components/ui/field'
import { formatTimestamp } from './format-timestamp'

export interface RestoreBackupDialogProps {
  open: boolean
  preview: RestorePreview
  isRestoring?: boolean
  error?: string
  onConfirm: () => void
  onClose: () => void
}

export function RestoreBackupDialog({
  open,
  preview,
  isRestoring = false,
  error,
  onConfirm,
  onClose
}: RestoreBackupDialogProps): React.JSX.Element {
  const { exportedAt, backup, current } = preview
  const hasCurrentData = current.applications > 0
  const warning = describeLoss(backup, current)

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !isRestoring && onClose()}>
      <AlertDialogContent className="data-[size=default]:sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>從這個備份還原？</AlertDialogTitle>
          <AlertDialogDescription>
            {hasCurrentData
              ? '目前的所有資料會被備份檔的內容取代。取代前會先自動備份目前的資料。'
              : '目前沒有資料，還原不會覆蓋任何內容。'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex flex-col gap-2 text-sm">
          <p className="text-muted-foreground">
            備份時間：
            <span className="text-foreground tabular-nums">{formatTimestamp(exportedAt)}</span>
          </p>
          <table className="w-full tabular-nums">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <td />
                <th scope="col" className="py-1.5 font-normal">
                  備份檔
                </th>
                <th scope="col" className="py-1.5 font-normal">
                  目前資料
                </th>
              </tr>
            </thead>
            <tbody>
              <CountRow label="應徵" backup={backup.applications} current={current.applications} />
              <CountRow label="行程" backup={backup.events} current={current.events} />
            </tbody>
          </table>
          {warning && (
            <p className="flex items-start gap-1.5">
              <TriangleAlertIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
              {warning}
            </p>
          )}
        </div>
        {error && <FieldError>{error}</FieldError>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isRestoring}>取消</AlertDialogCancel>
          <AlertDialogAction disabled={isRestoring} onClick={onConfirm}>
            {isRestoring ? '還原中…' : '還原'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function CountRow({
  label,
  backup,
  current
}: {
  label: string
  backup: number
  current: number
}): React.JSX.Element {
  return (
    <tr>
      <th scope="row" className="py-1.5 text-left font-normal text-muted-foreground">
        {label}
      </th>
      <td className="py-1.5">{backup} 筆</td>
      <td className="py-1.5">{current} 筆</td>
    </tr>
  )
}

function describeLoss(backup: BackupCounts, current: BackupCounts): string | null {
  if (current.applications === 0) return null
  if (backup.applications === 0) return '這個備份檔沒有任何資料，還原後會是空白的。'

  const missing = [
    { label: '應徵', count: current.applications - backup.applications },
    { label: '行程', count: current.events - backup.events }
  ].filter(({ count }) => count > 0)
  if (missing.length === 0) return null
  return `備份檔比目前少 ${missing.map(({ label, count }) => `${count} 筆${label}`).join('、')}。`
}
