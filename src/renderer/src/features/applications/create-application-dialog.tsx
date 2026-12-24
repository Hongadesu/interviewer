import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { CreateApplicationForm, type CreateApplicationFormProps } from './create-application-form'

export interface CreateApplicationDialogProps extends Omit<CreateApplicationFormProps, 'onCancel'> {
  open: boolean
  onClose: () => void
}

export function CreateApplicationDialog({
  open,
  onClose,
  ...formProps
}: CreateApplicationDialogProps): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !formProps.isSaving && onClose()}>
      <DialogContent className="max-h-[calc(100%-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>新增應徵</DialogTitle>
        </DialogHeader>
        <CreateApplicationForm {...formProps} onCancel={onClose} />
      </DialogContent>
    </Dialog>
  )
}
