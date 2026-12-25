import { useEffect, useId, useState } from 'react'
import {
  INTERVIEW_RESULTS,
  type EventDetail,
  type InterviewResult,
  type RecordResultInput
} from '@shared/events'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { FieldError, FieldLegend, FieldSet } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { FormField } from '@/features/applications/form-field'
import { getEventTitle, INTERVIEW_RESULT_LABELS } from './labels'

export interface RecordResultDialogProps {
  open: boolean
  event: EventDetail
  isSaving?: boolean
  saveError?: string
  onSubmit: (input: RecordResultInput) => void
  onClose: () => void
  onDirtyChange?: (isDirty: boolean) => void
  /** Dialogs stacked on top of this one. */
  children?: React.ReactNode
}

export function RecordResultDialog({
  open,
  event,
  isSaving = false,
  onClose,
  children,
  ...formProps
}: RecordResultDialogProps): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !isSaving && onClose()}>
      <DialogContent className="max-h-[calc(100%-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>記錄面試結果</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            {event.company} · {getEventTitle(event)}
          </DialogDescription>
        </DialogHeader>
        <ResultForm {...formProps} event={event} isSaving={isSaving} onCancel={onClose} />
      </DialogContent>
      {children}
    </Dialog>
  )
}

function ResultForm({
  event,
  isSaving,
  saveError,
  onSubmit,
  onCancel,
  onDirtyChange
}: Omit<RecordResultDialogProps, 'open' | 'onClose' | 'children'> & {
  onCancel: () => void
}): React.JSX.Element {
  const id = useId()
  const initialReview = event.interview?.review ?? ''
  const [result, setResult] = useState<InterviewResult | null>(event.result)
  const [review, setReview] = useState(initialReview)
  const isDirty = result !== event.result || review !== initialReview

  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange])

  return (
    <form
      className="contents"
      onSubmit={(submitEvent) => {
        submitEvent.preventDefault()
        if (result && !isSaving) onSubmit({ result, review })
      }}
    >
      <FieldSet>
        <FieldLegend id={id} variant="label">
          結果
        </FieldLegend>
        <RadioGroup
          aria-labelledby={id}
          className="grid-cols-3"
          value={result}
          onValueChange={(next) => setResult(next as InterviewResult)}
        >
          {INTERVIEW_RESULTS.map((item) => (
            <Label key={item} className="py-1 font-normal">
              <RadioGroupItem value={item} />
              {INTERVIEW_RESULT_LABELS[item]}
            </Label>
          ))}
        </RadioGroup>
      </FieldSet>
      <FormField label="回顧">
        {(controlProps) => (
          <Textarea
            {...controlProps}
            className="max-h-80 min-h-28"
            placeholder="被問了什麼？哪裡可以更好？"
            value={review}
            onChange={(changeEvent) => setReview(changeEvent.target.value)}
          />
        )}
      </FormField>
      {saveError && <FieldError>{saveError}</FieldError>}
      <DialogFooter>
        <Button type="button" variant="outline" disabled={isSaving} onClick={onCancel}>
          取消
        </Button>
        <Button type="submit" disabled={!result || isSaving}>
          {isSaving ? '儲存中…' : '儲存'}
        </Button>
      </DialogFooter>
    </form>
  )
}
