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

export interface DeleteApplicationDialogProps {
  open: boolean
  company: string
  title: string
  eventCount?: number
  isDeleting?: boolean
  deleteError?: string
  onConfirm: () => void
  onCancel: () => void
}

export function DeleteApplicationDialog({
  open,
  company,
  title,
  eventCount = 0,
  isDeleting = false,
  deleteError,
  onConfirm,
  onCancel
}: DeleteApplicationDialogProps): React.JSX.Element {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !isDeleting && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>刪除這筆應徵？</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            「{company}・{title}」的職缺資訊、筆記與時間軸
            {eventCount > 0 && `，以及 ${eventCount} 個行程`}都會刪除，無法復原。
          </AlertDialogDescription>
        </AlertDialogHeader>
        {deleteError && <FieldError>{deleteError}</FieldError>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>取消</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={isDeleting} onClick={onConfirm}>
            {isDeleting ? '刪除中…' : '刪除'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
