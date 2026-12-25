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

export type EventRemoval = 'cancel' | 'delete'

const TEXTS: Record<
  EventRemoval,
  { title: string; description: string; confirm: string; pending: string }
> = {
  cancel: {
    title: '取消這個行程？',
    description: '會保留在時間軸，之後可以恢復。',
    confirm: '取消行程',
    pending: '取消中…'
  },
  delete: {
    title: '刪除這個行程？',
    description: '行程與其中的筆記都會刪除，無法復原。',
    confirm: '刪除',
    pending: '刪除中…'
  }
}

export interface EventRemovalDialogProps {
  open: boolean
  removal: EventRemoval
  company: string
  eventTitle: string
  isPending?: boolean
  error?: string
  onConfirm: () => void
  onClose: () => void
  /** Returns the element to focus after closing, or `true` for the previous one. */
  finalFocus?: () => HTMLElement | true
}

export function EventRemovalDialog({
  open,
  removal,
  company,
  eventTitle,
  isPending = false,
  error,
  onConfirm,
  onClose,
  finalFocus
}: EventRemovalDialogProps): React.JSX.Element {
  const texts = TEXTS[removal]

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !isPending && onClose()}>
      <AlertDialogContent finalFocus={finalFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>{texts.title}</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            「{company} · {eventTitle}」{texts.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <FieldError>{error}</FieldError>}
        <AlertDialogFooter>
          {/* "Cancel" would be ambiguous next to cancelling the event itself. */}
          <AlertDialogCancel disabled={isPending}>返回</AlertDialogCancel>
          <AlertDialogAction
            variant={removal === 'delete' ? 'destructive' : 'default'}
            disabled={isPending}
            onClick={onConfirm}
          >
            {isPending ? texts.pending : texts.confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
