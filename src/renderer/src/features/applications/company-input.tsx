import { useState } from 'react'
import { Autocomplete } from '@base-ui/react/autocomplete'
import { Input } from '@/components/ui/input'

export interface CompanyInputProps extends Omit<
  React.ComponentProps<typeof Autocomplete.Input>,
  'value' | 'onChange' | 'render'
> {
  value: string
  suggestions: string[]
  onValueChange: (value: string) => void
}

export function CompanyInput({
  value,
  suggestions,
  onValueChange,
  ...inputProps
}: CompanyInputProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false)
  const query = value.trim().toLowerCase()
  const matches = suggestions.filter((company) => company.toLowerCase().includes(query))

  return (
    <Autocomplete.Root
      items={matches}
      filter={null}
      value={value}
      onValueChange={onValueChange}
      // An open popup hides the other fields from assistive technology, even when it is empty.
      open={isOpen && matches.length > 0}
      onOpenChange={setIsOpen}
    >
      <Autocomplete.Input {...inputProps} render={<Input />} />
      <Autocomplete.Portal>
        <Autocomplete.Positioner sideOffset={4} className="isolate z-50">
          <Autocomplete.Popup className="max-h-(--available-height) w-(--anchor-width) overflow-y-auto rounded-lg bg-popover p-1 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 data-empty:hidden">
            <Autocomplete.List aria-label="公司建議">
              {(company: string) => (
                <Autocomplete.Item
                  key={company}
                  value={company}
                  className="cursor-default rounded-md px-1.5 py-1 outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                >
                  {company}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  )
}
