import { useEffect, useState } from 'react'
import { WORK_MODES, type ApplicationFields, type WorkMode } from '@shared/applications'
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
import { SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { CompanyInput } from './company-input'
import { FormField } from './form-field'
import { WORK_MODE_LABELS } from './labels'
import { focusFirstInvalidField, validateJobIdentity } from './validation'

export interface ApplicationDetailFormProps {
  initialValues: ApplicationFields
  companySuggestions: string[]
  isSaving?: boolean
  saveError?: string
  onSubmit: (values: ApplicationFields) => void
  onCancel: () => void
  onDirtyChange?: (isDirty: boolean) => void
}

type TextFieldName = Exclude<keyof ApplicationFields, 'workMode'>

const WORK_MODE_ITEMS: { value: WorkMode | null; label: string }[] = [
  { value: null, label: '未指定' },
  ...WORK_MODES.map((value) => ({ value, label: WORK_MODE_LABELS[value] }))
]

export function ApplicationDetailForm({
  initialValues,
  companySuggestions,
  isSaving = false,
  saveError,
  onSubmit,
  onCancel,
  onDirtyChange
}: ApplicationDetailFormProps): React.JSX.Element {
  const [initial] = useState(() => pickFields(initialValues))
  const [values, setValues] = useState(initial)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const errors = hasSubmitted ? validateJobIdentity(values) : {}
  const isDirty = JSON.stringify(values) !== JSON.stringify(initial)

  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange])

  function change(patch: Partial<ApplicationFields>): void {
    setValues((current) => ({ ...current, ...patch }))
  }

  function bindText(name: TextFieldName): {
    value: string
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void
  } {
    return {
      value: values[name],
      onChange: (event) => change({ [name]: event.target.value })
    }
  }

  function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>): void {
    event.preventDefault()
    if (isSaving) return
    setHasSubmitted(true)

    if (Object.keys(validateJobIdentity(values)).length > 0) {
      focusFirstInvalidField(event.currentTarget)
      return
    }
    onSubmit(values)
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex min-h-full flex-col">
      <SheetHeader>
        <SheetTitle>編輯應徵</SheetTitle>
      </SheetHeader>
      <FieldGroup className="px-4 pb-4">
        <FormField label="公司" isRequired error={errors.company}>
          {(controlProps) => (
            <CompanyInput
              {...controlProps}
              required
              value={values.company}
              suggestions={companySuggestions}
              onValueChange={(company) => change({ company })}
            />
          )}
        </FormField>
        <FormField label="職稱" isRequired error={errors.title}>
          {(controlProps) => <Input {...controlProps} required {...bindText('title')} />}
        </FormField>
        <FormField label="連結" error={errors.url}>
          {(controlProps) => (
            <Input {...controlProps} type="url" placeholder="https://" {...bindText('url')} />
          )}
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="地點">
            {(controlProps) => <Input {...controlProps} {...bindText('location')} />}
          </FormField>
          <FormField label="工作形式">
            {(controlProps) => (
              <Select
                items={WORK_MODE_ITEMS}
                value={values.workMode}
                onValueChange={(workMode) => change({ workMode })}
              >
                <SelectTrigger {...controlProps} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent aria-label="工作形式">
                  {WORK_MODE_ITEMS.map(({ value, label }) => (
                    <SelectItem key={label} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </FormField>
          <FormField label="薪資">
            {(controlProps) => <Input {...controlProps} {...bindText('salary')} />}
          </FormField>
          <FormField label="來源">
            {(controlProps) => <Input {...controlProps} {...bindText('source')} />}
          </FormField>
        </div>
        <FormField label="筆記">
          {(controlProps) => (
            <Textarea {...controlProps} className="max-h-60" {...bindText('notes')} />
          )}
        </FormField>
        <FormField label="職缺描述">
          {(controlProps) => (
            <Textarea
              {...controlProps}
              className="max-h-80 min-h-32"
              placeholder="貼上職缺內容，下架後仍可查看"
              {...bindText('description')}
            />
          )}
        </FormField>
      </FieldGroup>
      <SheetFooter className="sticky bottom-0 border-t bg-popover">
        {saveError && <FieldError>{saveError}</FieldError>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={isSaving} onClick={onCancel}>
            取消
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? '儲存中…' : '儲存'}
          </Button>
        </div>
      </SheetFooter>
    </form>
  )
}

function pickFields(source: ApplicationFields): ApplicationFields {
  const { company, title, url, location, workMode, salary, source: origin } = source
  const { description, notes } = source
  return { company, title, url, location, workMode, salary, source: origin, description, notes }
}
