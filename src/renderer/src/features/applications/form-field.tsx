import { useId } from 'react'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'

interface ControlProps {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

export interface FormFieldProps {
  label: string
  error?: string
  isRequired?: boolean
  className?: string
  children: (controlProps: ControlProps) => React.ReactNode
}

export function FormField({
  label,
  error,
  isRequired = false,
  className,
  children
}: FormFieldProps): React.JSX.Element {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <Field data-invalid={Boolean(error)} className={className}>
      <FieldLabel htmlFor={id}>
        {label}
        {isRequired && <span className="font-normal text-muted-foreground">必填</span>}
      </FieldLabel>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? errorId : undefined
      })}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  )
}
