import { useId } from 'react'
import { OUTCOMES, type Outcome } from '@shared/applications'
import { FieldError, FieldLegend, FieldSet } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { OUTCOME_LABELS } from './labels'

export interface OutcomePickerProps {
  value: Outcome | null
  onValueChange: (outcome: Outcome) => void
  error?: string
}

export function OutcomePicker({
  value,
  onValueChange,
  error
}: OutcomePickerProps): React.JSX.Element {
  const id = useId()

  return (
    <FieldSet>
      <FieldLegend id={id} variant="label">
        結果
      </FieldLegend>
      <RadioGroup
        aria-labelledby={id}
        aria-describedby={error ? `${id}-error` : undefined}
        className="grid-cols-2"
        value={value}
        onValueChange={(next) => onValueChange(next as Outcome)}
      >
        {OUTCOMES.map((outcome) => (
          <Label key={outcome} className="py-1 font-normal">
            <RadioGroupItem value={outcome} aria-invalid={Boolean(error)} />
            {OUTCOME_LABELS[outcome]}
          </Label>
        ))}
      </RadioGroup>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </FieldSet>
  )
}
