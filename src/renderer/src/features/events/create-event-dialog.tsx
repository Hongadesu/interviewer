import { useRef } from 'react'
import type { CreateEventInput } from '@shared/events'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EventForm, type EventFormProps } from './event-form'
import { createFormValues, toCreateInput, type EventFormDefaults } from './event-form-values'

export interface CreateEventDialogProps extends Pick<
  EventFormProps,
  'applications' | 'events' | 'isSaving' | 'saveError' | 'onDirtyChange'
> {
  open: boolean
  defaults: EventFormDefaults
  onSubmit: (input: CreateEventInput) => void
  onClose: () => void
  /** Dialogs stacked on top of this one. */
  children?: React.ReactNode
}

export function CreateEventDialog({
  open,
  defaults,
  onSubmit,
  onClose,
  children,
  ...formProps
}: CreateEventDialogProps): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null)

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !formProps.isSaving && onClose()}>
      <DialogContent
        ref={ref}
        // Skips the help button, which comes first.
        initialFocus={() =>
          ref.current?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')
        }
        className="max-h-[calc(100%-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>新增行程</DialogTitle>
        </DialogHeader>
        <EventForm
          {...formProps}
          initialValues={createFormValues(defaults)}
          onSubmit={(values) => onSubmit(toCreateInput(values))}
          onCancel={onClose}
        />
      </DialogContent>
      {children}
    </Dialog>
  )
}
