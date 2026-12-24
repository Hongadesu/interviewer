import { useEffect, useId, useState } from 'react'
import { TriangleAlertIcon } from 'lucide-react'
import { STAGES } from '@shared/applications'
import {
  EVENT_TYPES,
  findConflicts,
  getNextRound,
  hasDuration,
  INTERVIEW_FORMATS,
  type EventSummary,
  type EventType,
  type InterviewFormat
} from '@shared/events'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DialogFooter } from '@/components/ui/dialog'
import { FieldError, FieldGroup, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { FormField } from '@/features/applications/form-field'
import { STAGE_LABELS } from '@/features/applications/labels'
import { focusFirstInvalidField } from '@/features/applications/validation'
import { ApplicationPicker, type ApplicationOption } from './application-picker'
import {
  changeStartTime,
  getDefaultStage,
  getEndDayOffset,
  getSchedule,
  validateEvent,
  type EventFormErrors,
  type EventFormValues,
  type NewApplicationValues
} from './event-form-values'
import { formatSchedule } from './event-time'
import { EventTypeIcon } from './event-type-icon'
import {
  EVENT_TYPE_LABELS,
  getEventTitle,
  INTERVIEW_FORMAT_LABELS,
  INTERVIEW_LOCATION_LABELS
} from './labels'

const TITLE_PLACEHOLDERS: Record<EventType, string> = {
  interview: '例如：主管面',
  assessment: '例如：線上測驗',
  deadline: '例如：回覆 Offer',
  follow_up: '例如：詢問進度'
}

const FORMAT_ITEMS: { value: InterviewFormat | null; label: string }[] = [
  { value: null, label: '未指定' },
  ...INTERVIEW_FORMATS.map((value) => ({ value, label: INTERVIEW_FORMAT_LABELS[value] }))
]

const OPEN_STAGES = STAGES.filter((stage) => stage !== 'closed')

export interface EventFormProps {
  initialValues: EventFormValues
  applications: ApplicationOption[]
  /** Used for conflicts and the default round. */
  events: EventSummary[]
  /** Set when editing; the type and application can then no longer change. */
  eventId?: number
  /** Finished events keep their time. */
  isScheduleLocked?: boolean
  hasReview?: boolean
  isSaving?: boolean
  saveError?: string
  onSubmit: (values: EventFormValues) => void
  onCancel: () => void
  onDirtyChange?: (isDirty: boolean) => void
}

export function EventForm({
  initialValues,
  applications,
  events,
  eventId,
  isScheduleLocked = false,
  hasReview = false,
  isSaving = false,
  saveError,
  onSubmit,
  onCancel,
  onDirtyChange
}: EventFormProps): React.JSX.Element {
  const typeLabelId = useId()
  const [initial] = useState(initialValues)
  const [values, setValues] = useState(initial)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const isEditing = eventId !== undefined
  const isDirty = JSON.stringify(values) !== JSON.stringify(initial)
  const errors: EventFormErrors = hasSubmitted ? validateEvent(values) : {}

  const { type, applicationId, newApplication } = values
  const isInterview = type === 'interview'
  const schedule = getSchedule(values)
  const conflicts =
    schedule && !isScheduleLocked ? findConflicts({ id: eventId, schedule }, events) : []
  const nextRound = getNextRound(
    newApplication ? [] : events.filter((event) => event.applicationId === applicationId)
  )

  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange])

  function change(patch: Partial<EventFormValues>): void {
    setValues((current) => ({ ...current, ...patch }))
  }

  function bindText(
    name: 'title' | 'location' | 'interviewers' | 'preparationNotes' | 'review' | 'date' | 'endTime'
  ): {
    value: string
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void
  } {
    return { value: values[name], onChange: (event) => change({ [name]: event.target.value }) }
  }

  function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>): void {
    event.preventDefault()
    if (isSaving) return
    setHasSubmitted(true)

    if (Object.keys(validateEvent(values)).length > 0) {
      focusFirstInvalidField(event.currentTarget)
      return
    }
    onSubmit(values)
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      <FieldGroup>
        {!isEditing && (
          <FieldSet>
            <FieldLegend id={typeLabelId} variant="label">
              類型
            </FieldLegend>
            <RadioGroup
              aria-labelledby={typeLabelId}
              className="grid-cols-4"
              value={type}
              onValueChange={(next) => change({ type: next as EventType })}
            >
              {EVENT_TYPES.map((item) => (
                <Label
                  key={item}
                  className="gap-1.5 rounded-lg border px-2.5 py-2 font-normal has-data-checked:border-primary has-data-checked:bg-primary/5"
                >
                  <RadioGroupItem value={item} />
                  <EventTypeIcon type={item} />
                  {EVENT_TYPE_LABELS[item]}
                </Label>
              ))}
            </RadioGroup>
          </FieldSet>
        )}
        {!isEditing &&
          (newApplication ? (
            <NewApplicationFields
              values={newApplication}
              defaultStage={getDefaultStage(type)}
              errors={errors}
              onChange={(patch) => change({ newApplication: { ...newApplication, ...patch } })}
              onCancel={() => change({ newApplication: null })}
            />
          ) : (
            <FormField label="應徵" isRequired error={errors.application}>
              {(controlProps) => (
                <ApplicationPicker
                  {...controlProps}
                  required
                  applications={applications}
                  value={applications.find(({ id }) => id === applicationId) ?? null}
                  onValueChange={(application) =>
                    change({ applicationId: application?.id ?? null })
                  }
                  onCreate={(company) =>
                    change({ newApplication: { company, title: '', stage: null } })
                  }
                />
              )}
            </FormField>
          ))}
        <ScheduleFields
          values={values}
          errors={errors}
          isLocked={isScheduleLocked}
          onChange={change}
        />
        <div role="status" className="empty:hidden">
          {conflicts.length > 0 && <ConflictNotice conflicts={conflicts} />}
        </div>
        <div className={isInterview ? 'grid grid-cols-[6rem_1fr] gap-4' : undefined}>
          {isInterview && (
            <FormField label="輪次" error={errors.round}>
              {(controlProps) => (
                <Input
                  {...controlProps}
                  type="number"
                  min={1}
                  value={values.round ?? nextRound}
                  onChange={(event) => change({ round: event.target.value })}
                />
              )}
            </FormField>
          )}
          <FormField label="名稱">
            {(controlProps) => (
              <Input
                {...controlProps}
                placeholder={TITLE_PLACEHOLDERS[type]}
                {...bindText('title')}
              />
            )}
          </FormField>
        </div>
        {isInterview && (
          <>
            <div className="grid grid-cols-[6rem_1fr] gap-4">
              <FormField label="形式">
                {(controlProps) => (
                  <Select
                    items={FORMAT_ITEMS}
                    value={values.format}
                    onValueChange={(format) => change({ format })}
                  >
                    <SelectTrigger {...controlProps} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent aria-label="形式">
                      {FORMAT_ITEMS.map(({ value, label }) => (
                        <SelectItem key={label} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </FormField>
              <FormField
                label={values.format ? INTERVIEW_LOCATION_LABELS[values.format] : '會議連結或地址'}
              >
                {(controlProps) => <Input {...controlProps} {...bindText('location')} />}
              </FormField>
            </div>
            <FormField label="面試官">
              {(controlProps) => <Input {...controlProps} {...bindText('interviewers')} />}
            </FormField>
            <FormField label="準備筆記">
              {(controlProps) => (
                <Textarea
                  {...controlProps}
                  className="max-h-60"
                  {...bindText('preparationNotes')}
                />
              )}
            </FormField>
            {hasReview && (
              <FormField label="回顧">
                {(controlProps) => (
                  <Textarea {...controlProps} className="max-h-60" {...bindText('review')} />
                )}
              </FormField>
            )}
          </>
        )}
      </FieldGroup>
      <DialogFooter className="sticky -bottom-4 bg-popover sm:items-center">
        {saveError && <FieldError className="flex-1">{saveError}</FieldError>}
        <Button type="button" variant="outline" disabled={isSaving} onClick={onCancel}>
          取消
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? '儲存中…' : isEditing ? '儲存' : '新增'}
        </Button>
      </DialogFooter>
    </form>
  )
}

function NewApplicationFields({
  values,
  defaultStage,
  errors,
  onChange,
  onCancel
}: {
  values: NewApplicationValues
  defaultStage: NonNullable<NewApplicationValues['stage']>
  errors: EventFormErrors
  onChange: (patch: Partial<NewApplicationValues>) => void
  onCancel: () => void
}): React.JSX.Element {
  return (
    <FieldSet className="rounded-lg border p-3">
      <FieldLegend variant="label" className="px-1">
        新的應徵
      </FieldLegend>
      <FormField label="公司" isRequired error={errors.company}>
        {(controlProps) => (
          <Input
            {...controlProps}
            required
            value={values.company}
            onChange={(event) => onChange({ company: event.target.value })}
          />
        )}
      </FormField>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="職稱" isRequired error={errors.jobTitle}>
          {(controlProps) => (
            <Input
              {...controlProps}
              required
              // Choosing to create an application removes the focused search field.
              autoFocus
              value={values.title}
              onChange={(event) => onChange({ title: event.target.value })}
            />
          )}
        </FormField>
        <FormField label="階段">
          {(controlProps) => (
            <Select
              items={STAGE_LABELS}
              value={values.stage ?? defaultStage}
              onValueChange={(stage) => stage && onChange({ stage })}
            >
              <SelectTrigger {...controlProps} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent aria-label="階段">
                {OPEN_STAGES.map((stage) => (
                  <SelectItem key={stage} value={stage}>
                    {STAGE_LABELS[stage]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>
      </div>
      <Button type="button" variant="link" size="sm" className="self-start px-0" onClick={onCancel}>
        改選既有的應徵
      </Button>
    </FieldSet>
  )
}

function ScheduleFields({
  values,
  errors,
  isLocked,
  onChange
}: {
  values: EventFormValues
  errors: EventFormErrors
  isLocked: boolean
  onChange: (patch: Partial<EventFormValues>) => void
}): React.JSX.Element {
  const { type, isAllDay, date, startTime, endTime } = values
  const needsEnd = hasDuration(type)

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-4">
        <FormField label="日期" error={errors.date}>
          {(controlProps) => (
            <Input
              {...controlProps}
              type="date"
              required
              disabled={isLocked}
              className="dark:scheme-dark"
              value={date}
              onChange={(event) => onChange({ date: event.target.value })}
            />
          )}
        </FormField>
        {(needsEnd || !isAllDay) && (
          <FormField label={needsEnd ? '開始' : '時間'} error={errors.startTime}>
            {(controlProps) => (
              <Input
                {...controlProps}
                type="time"
                required
                disabled={isLocked}
                className="dark:scheme-dark"
                value={startTime}
                onChange={(event) => onChange(changeStartTime(values, event.target.value))}
              />
            )}
          </FormField>
        )}
        {needsEnd && (
          <FormField label={describeEnd(getEndDayOffset(values))} error={errors.endTime}>
            {(controlProps) => (
              <Input
                {...controlProps}
                type="time"
                required
                disabled={isLocked}
                className="dark:scheme-dark"
                value={endTime}
                onChange={(event) => onChange({ endTime: event.target.value, extraDays: 0 })}
              />
            )}
          </FormField>
        )}
      </div>
      {!needsEnd && (
        <Label className="w-fit font-normal">
          <Checkbox
            checked={isAllDay}
            disabled={isLocked}
            onCheckedChange={(checked) => onChange({ isAllDay: checked })}
          />
          全天
        </Label>
      )}
      {isLocked && (
        <p className="text-sm text-muted-foreground">已完成或已取消的行程，需先恢復才能改期。</p>
      )}
    </div>
  )
}

function describeEnd(dayOffset: number): string {
  if (dayOffset === 0) return '結束'
  return dayOffset === 1 ? '結束（隔天）' : `結束（${dayOffset} 天後）`
}

function ConflictNotice({ conflicts }: { conflicts: EventSummary[] }): React.JSX.Element {
  return (
    <div className="flex gap-2 rounded-lg border bg-muted/50 p-3 text-sm">
      <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-medium">與其他行程時間重疊，仍可儲存</p>
        <ul>
          {conflicts.map((event) => (
            <li key={event.id} className="wrap-anywhere">
              {event.company} · {getEventTitle(event)}
              <br />
              {formatSchedule(event.schedule)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
