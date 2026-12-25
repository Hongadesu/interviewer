import { useId } from 'react'
import { EVENT_TYPES, type EventType } from '@shared/events'
import { FieldLegend, FieldSet } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { EventTypeHelp } from './event-type-help'
import { EventTypeIcon } from './event-type-icon'
import { EVENT_TYPE_LABELS } from './labels'

const EXAMPLES: Record<EventType, string> = {
  interview: '面談、一面、二面',
  assessment: '筆試、線上測驗、作業時段',
  deadline: '投遞截止、作業繳交、Offer 回覆',
  follow_up: '詢問進度、寄感謝信'
}

export interface EventTypePickerProps {
  value: EventType
  onValueChange: (type: EventType) => void
}

export function EventTypePicker({ value, onValueChange }: EventTypePickerProps): React.JSX.Element {
  const id = useId()

  return (
    <FieldSet>
      <FieldLegend variant="label" className="flex items-center gap-1">
        <span id={id}>類型</span>
        <EventTypeHelp />
      </FieldLegend>
      <TooltipProvider delay={300}>
        <RadioGroup
          aria-labelledby={id}
          className="grid-cols-4"
          value={value}
          onValueChange={(next) => onValueChange(next as EventType)}
        >
          {EVENT_TYPES.map((type) => (
            <Tooltip
              key={type}
              onOpenChange={(_, details) => {
                // The form focuses an option when it opens; a tooltip would then swallow Escape.
                if (details.reason === 'trigger-focus') details.cancel()
              }}
            >
              <TooltipTrigger
                render={
                  <Label className="gap-1.5 rounded-lg border px-2.5 py-2 font-normal has-data-checked:border-primary has-data-checked:bg-primary/5" />
                }
              >
                <RadioGroupItem value={type} aria-describedby={`${id}-${type}`} />
                <EventTypeIcon type={type} />
                {EVENT_TYPE_LABELS[type]}
              </TooltipTrigger>
              <TooltipContent side="bottom">{EXAMPLES[type]}</TooltipContent>
            </Tooltip>
          ))}
        </RadioGroup>
      </TooltipProvider>
      {/* Tooltips are not announced, so screen readers get the examples from here. */}
      <div hidden>
        {EVENT_TYPES.map((type) => (
          <span key={type} id={`${id}-${type}`}>
            {EXAMPLES[type]}
          </span>
        ))}
      </div>
    </FieldSet>
  )
}
