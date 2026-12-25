import { useState } from 'react'
import type { Outcome } from '@shared/applications'
import type { EventSummary } from '@shared/events'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { FieldError } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { formatRelativeStart } from '@/features/events/event-time'
import { EventTypeIcon } from '@/features/events/event-type-icon'
import { getEventTitle } from '@/features/events/labels'
import { OutcomePicker } from './outcome-picker'

export interface OutcomeDialogProps {
  open: boolean
  company: string
  suggestedOutcome?: Outcome
  /** The events that can be cancelled together with closing the application. */
  upcomingEvents?: EventSummary[]
  now?: Date
  isSaving?: boolean
  error?: string
  onConfirm: (outcome: Outcome, cancelEventIds: number[]) => void
  onCancel: () => void
}

export function OutcomeDialog({
  open,
  company,
  isSaving = false,
  onCancel,
  ...formProps
}: OutcomeDialogProps): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !isSaving && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>結束這筆應徵</DialogTitle>
          <DialogDescription className="wrap-anywhere">{company} 的結果是？</DialogDescription>
        </DialogHeader>
        <OutcomeForm {...formProps} isSaving={isSaving} onCancel={onCancel} />
      </DialogContent>
    </Dialog>
  )
}

function OutcomeForm({
  suggestedOutcome,
  upcomingEvents = [],
  now = new Date(),
  isSaving,
  error,
  onConfirm,
  onCancel
}: Omit<OutcomeDialogProps, 'open' | 'company'>): React.JSX.Element {
  const [outcome, setOutcome] = useState<Outcome | null>(suggestedOutcome ?? null)
  const [shouldCancelEvents, setShouldCancelEvents] = useState(false)

  function handleConfirm(): void {
    if (!outcome) return
    onConfirm(outcome, shouldCancelEvents ? upcomingEvents.map(({ id }) => id) : [])
  }

  return (
    <>
      <OutcomePicker value={outcome} onValueChange={setOutcome} />
      {upcomingEvents.length > 0 && (
        <div className="flex flex-col gap-2 border-t pt-4">
          <Label className="font-normal">
            <Checkbox checked={shouldCancelEvents} onCheckedChange={setShouldCancelEvents} />
            同時取消 {upcomingEvents.length} 個未來行程
          </Label>
          <ul className="flex flex-col gap-1 pl-6 text-xs text-muted-foreground">
            {upcomingEvents.map((event) => (
              <li key={event.id} className="flex items-center gap-1.5">
                <EventTypeIcon type={event.type} />
                <span className="min-w-0 truncate">{getEventTitle(event)}</span>
                <span className="ml-auto shrink-0">{formatRelativeStart(event.schedule, now)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && <FieldError>{error}</FieldError>}
      <DialogFooter>
        <Button variant="outline" disabled={isSaving} onClick={onCancel}>
          取消
        </Button>
        <Button disabled={!outcome || isSaving} onClick={handleConfirm}>
          {isSaving ? '儲存中…' : '移到已結束'}
        </Button>
      </DialogFooter>
    </>
  )
}
