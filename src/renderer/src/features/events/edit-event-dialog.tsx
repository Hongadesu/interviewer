import { getEventStatus, type EventDetail, type UpdateEventInput } from '@shared/events'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { EventForm, type EventFormProps } from './event-form'
import { toFormValues, toUpdateInput } from './event-form-values'
import { EVENT_TYPE_LABELS } from './labels'

export interface EditEventDialogProps extends Pick<
  EventFormProps,
  'events' | 'isSaving' | 'saveError' | 'onDirtyChange'
> {
  open: boolean
  event: EventDetail
  now: Date
  onSubmit: (input: UpdateEventInput) => void
  onClose: () => void
  /** Dialogs stacked on top of this one. */
  children?: React.ReactNode
}

export function EditEventDialog({
  open,
  event,
  now,
  onSubmit,
  onClose,
  children,
  ...formProps
}: EditEventDialogProps): React.JSX.Element {
  const status = getEventStatus(event, now)

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !formProps.isSaving && onClose()}>
      <DialogContent className="max-h-[calc(100%-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>編輯{EVENT_TYPE_LABELS[event.type]}</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            {event.company} · {event.applicationTitle}
          </DialogDescription>
        </DialogHeader>
        <EventForm
          {...formProps}
          applications={[]}
          eventId={event.id}
          initialValues={toFormValues(event)}
          isScheduleLocked={status === 'completed' || status === 'cancelled'}
          hasReview={status !== 'upcoming' || Boolean(event.interview?.review)}
          onSubmit={(values) => onSubmit(toUpdateInput(values, event))}
          onCancel={onClose}
        />
      </DialogContent>
      {children}
    </Dialog>
  )
}
