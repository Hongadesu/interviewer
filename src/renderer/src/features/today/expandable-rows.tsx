import { Children, useState } from 'react'
import { Button } from '@/components/ui/button'

const COLLAPSED_COUNT = 5

export interface ExpandableRowsProps {
  /** Names the list for the expand button, for example `需要處理`. */
  label: string
  children: React.ReactNode
}

/** Shows the first rows and lets the user expand the rest. */
export function ExpandableRows({ label, children }: ExpandableRowsProps): React.JSX.Element {
  const [isExpanded, setIsExpanded] = useState(false)
  const rows = Children.toArray(children)
  const hiddenCount = rows.length - COLLAPSED_COUNT
  const buttonText = isExpanded ? '收合' : `顯示其餘 ${hiddenCount} 筆`

  return (
    <>
      <Rows>{isExpanded ? rows : rows.slice(0, COLLAPSED_COUNT)}</Rows>
      {hiddenCount > 0 && (
        <div className="px-3 pt-1">
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={isExpanded}
            aria-label={`${buttonText}：${label}`}
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {buttonText}
          </Button>
        </div>
      )}
    </>
  )
}

export function Rows({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <ul className="divide-y">
      {Children.map(children, (row) => (
        <li>{row}</li>
      ))}
    </ul>
  )
}
