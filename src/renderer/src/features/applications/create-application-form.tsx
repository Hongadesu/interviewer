import { useState } from 'react'
import {
  STAGES,
  type ApplicationSummary,
  type CreateApplicationInput,
  type Outcome,
  type Stage
} from '@shared/applications'
import { toLocalDate } from '@shared/local-date'
import { Button } from '@/components/ui/button'
import { FieldError, FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { CompanyInput } from './company-input'
import { FormField } from './form-field'
import { STAGE_LABELS } from './labels'
import { OutcomePicker } from './outcome-picker'
import { StageDot } from './stage-dot'
import { focusFirstInvalidField, validateJobIdentity, type JobIdentityErrors } from './validation'

export interface CreateApplicationFormProps {
  /** Used for company suggestions and duplicate detection. */
  existingApplications: Pick<ApplicationSummary, 'company' | 'title' | 'stage'>[]
  now: Date
  isSaving?: boolean
  saveError?: string
  onSubmit: (input: CreateApplicationInput) => void
  onCancel: () => void
}

interface FormValues {
  company: string
  title: string
  url: string
  stage: Stage
  outcome: Outcome | null
  lastContactDate: string
}

type FormErrors = JobIdentityErrors & { outcome?: string; lastContactDate?: string }

export function CreateApplicationForm({
  existingApplications,
  now,
  isSaving = false,
  saveError,
  onSubmit,
  onCancel
}: CreateApplicationFormProps): React.JSX.Element {
  const today = toLocalDate(now)
  const [values, setValues] = useState<FormValues>({
    company: '',
    title: '',
    url: '',
    stage: 'saved',
    outcome: null,
    lastContactDate: today
  })
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const errors = hasSubmitted ? validate(values, today) : {}
  const companies = [...new Set(existingApplications.map(({ company }) => company))]
  const isDuplicate = existingApplications.some(
    ({ company, title, stage }) =>
      stage !== 'closed' && isSameText(company, values.company) && isSameText(title, values.title)
  )

  function change(patch: Partial<FormValues>): void {
    setValues((current) => ({ ...current, ...patch }))
  }

  function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>): void {
    event.preventDefault()
    if (isSaving) return
    setHasSubmitted(true)

    if (Object.keys(validate(values, today)).length > 0) {
      focusFirstInvalidField(event.currentTarget)
      return
    }
    onSubmit(toInput(values))
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      <FieldGroup>
        <FormField label="公司" isRequired error={errors.company}>
          {(controlProps) => (
            <CompanyInput
              {...controlProps}
              required
              value={values.company}
              suggestions={companies}
              onValueChange={(company) => change({ company })}
            />
          )}
        </FormField>
        <FormField label="職稱" isRequired error={errors.title}>
          {(controlProps) => (
            <Input
              {...controlProps}
              required
              value={values.title}
              onChange={(event) => change({ title: event.target.value })}
            />
          )}
        </FormField>
        <FormField label="連結" error={errors.url}>
          {(controlProps) => (
            <Input
              {...controlProps}
              type="url"
              placeholder="https://"
              value={values.url}
              onChange={(event) => change({ url: event.target.value })}
            />
          )}
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="階段">
            {(controlProps) => (
              <Select
                items={STAGE_LABELS}
                value={values.stage}
                onValueChange={(stage) => stage && change({ stage })}
              >
                <SelectTrigger {...controlProps} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent aria-label="階段">
                  {STAGES.map((stage) => (
                    <SelectItem key={stage} value={stage}>
                      <StageDot stage={stage} className="self-center" />
                      {STAGE_LABELS[stage]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </FormField>
          {values.stage !== 'saved' && (
            <FormField label="最後聯絡日期" error={errors.lastContactDate}>
              {(controlProps) => (
                <Input
                  {...controlProps}
                  type="date"
                  max={today}
                  className="dark:scheme-dark"
                  value={values.lastContactDate}
                  onChange={(event) => change({ lastContactDate: event.target.value })}
                />
              )}
            </FormField>
          )}
        </div>
        {values.stage === 'closed' && (
          <OutcomePicker
            value={values.outcome}
            error={errors.outcome}
            onValueChange={(outcome) => change({ outcome })}
          />
        )}
      </FieldGroup>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {isDuplicate && '已有相同公司與職稱的應徵，仍可新增。'}
      </p>
      {saveError && <FieldError>{saveError}</FieldError>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={isSaving} onClick={onCancel}>
          取消
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? '新增中…' : '新增'}
        </Button>
      </div>
    </form>
  )
}

function validate(values: FormValues, today: string): FormErrors {
  return {
    ...validateJobIdentity(values),
    ...(values.stage !== 'saved' &&
      values.lastContactDate > today && { lastContactDate: '日期不可晚於今天' }),
    ...(values.stage === 'closed' && !values.outcome && { outcome: '請選擇結果' })
  }
}

function toInput(values: FormValues): CreateApplicationInput {
  const { stage, outcome, lastContactDate } = values
  const fields = {
    company: values.company.trim(),
    title: values.title.trim(),
    url: values.url.trim(),
    ...(stage !== 'saved' && lastContactDate && { lastContactDate })
  }

  if (stage !== 'closed') return { ...fields, stage }
  return { ...fields, stage, outcome: outcome! }
}

function isSameText(left: string, right: string): boolean {
  return left.trim().toLowerCase() === right.trim().toLowerCase()
}
