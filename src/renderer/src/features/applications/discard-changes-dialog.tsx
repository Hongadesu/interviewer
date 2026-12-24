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

export interface DiscardChangesDialogProps {
  open: boolean
  onDiscard: () => void
  onKeepEditing: () => void
}

export function DiscardChangesDialog({
  open,
  onDiscard,
  onKeepEditing
}: DiscardChangesDialogProps): React.JSX.Element {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onKeepEditing()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>放棄未儲存的修改？</AlertDialogTitle>
          <AlertDialogDescription>剛才的修改不會保留。</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>繼續編輯</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onDiscard}>
            放棄修改
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
