import { useState } from 'react'
import { Combobox } from '@base-ui/react/combobox'
import { PlusIcon } from 'lucide-react'
import type { ApplicationSummary } from '@shared/applications'
import { Input } from '@/components/ui/input'
import { STAGE_LABELS } from '@/features/applications/labels'

export type ApplicationOption = Pick<ApplicationSummary, 'id' | 'company' | 'title' | 'stage'>

export interface ApplicationPickerProps extends Omit<
  React.ComponentProps<typeof Combobox.Input>,
  'value' | 'onChange' | 'render'
> {
  applications: ApplicationOption[]
  value: ApplicationOption | null
  onValueChange: (application: ApplicationOption | null) => void
  /** Receives the search text as a suggestion for the company. */
  onCreate: (company: string) => void
}

const CREATE = 'create'

export function ApplicationPicker({
  applications,
  value,
  onValueChange,
  onCreate,
  ...inputProps
}: ApplicationPickerProps): React.JSX.Element {
  const [inputValue, setInputValue] = useState(value ? getLabel(value) : '')
  const query = inputValue.trim()
  // Opening the list again should offer every application, not just the selected one.
  const isSearching = query !== '' && !(value && getLabel(value) === inputValue)
  const matches = applications.filter(
    ({ company, title }) =>
      !isSearching ||
      `${company} ${title}`.toLowerCase().includes(query.toLowerCase()) ||
      getLabel({ company, title }).toLowerCase().includes(query.toLowerCase())
  )
  const options = [
    ...matches.filter(({ stage }) => stage !== 'closed'),
    ...matches.filter(({ stage }) => stage === 'closed'),
    CREATE
  ] as const

  return (
    <Combobox.Root<ApplicationOption | typeof CREATE>
      items={options}
      filter={null}
      value={value}
      inputValue={inputValue}
      autoHighlight
      itemToStringLabel={(option) => (option === CREATE ? '' : getLabel(option))}
      isItemEqualToValue={(option, selected) =>
        option === selected ||
        (option !== CREATE && selected !== CREATE && option.id === selected.id)
      }
      onInputValueChange={setInputValue}
      onValueChange={(option) => {
        if (option === CREATE) onCreate(isSearching ? query : '')
        else onValueChange(option)
      }}
    >
      <Combobox.Input placeholder="搜尋公司或職稱" {...inputProps} render={<Input />} />
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={4} className="isolate z-50">
          <Combobox.Popup className="max-h-[min(var(--available-height),18rem)] w-(--anchor-width) overflow-y-auto rounded-lg bg-popover p-1 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10">
            <Combobox.List aria-label="應徵">
              {(option: ApplicationOption | typeof CREATE) => (
                <Combobox.Item
                  key={option === CREATE ? CREATE : option.id}
                  value={option}
                  className="flex cursor-default items-center gap-2 rounded-md px-1.5 py-1 outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                >
                  {option === CREATE ? (
                    <>
                      <PlusIcon aria-hidden className="size-4 shrink-0" />
                      <span className="min-w-0 truncate">
                        {isSearching ? `新增應徵「${query}」` : '新增應徵'}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="min-w-0 flex-1 truncate">{getLabel(option)}</span>
                      <span className="shrink-0 text-xs">{STAGE_LABELS[option.stage]}</span>
                    </>
                  )}
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  )
}

function getLabel({ company, title }: Pick<ApplicationOption, 'company' | 'title'>): string {
  return `${company} · ${title}`
}
