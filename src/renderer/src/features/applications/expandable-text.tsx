import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const MAX_COLLAPSED_LINES = 8
const MAX_COLLAPSED_LENGTH = 300

export interface ExpandableTextProps {
  text: string
}

export function ExpandableText({ text }: ExpandableTextProps): React.JSX.Element {
  const id = useId()
  const [isExpanded, setIsExpanded] = useState(false)
  const isLong = text.length > MAX_COLLAPSED_LENGTH || text.split('\n').length > MAX_COLLAPSED_LINES

  return (
    <div className="flex flex-col items-start gap-1">
      <p
        id={id}
        className={cn(
          'text-sm/relaxed wrap-anywhere whitespace-pre-wrap',
          isLong && !isExpanded && 'line-clamp-8'
        )}
      >
        {text}
      </p>
      {isLong && (
        <Button
          variant="link"
          size="sm"
          className="px-0"
          aria-expanded={isExpanded}
          aria-controls={id}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? '收合' : '顯示全部'}
        </Button>
      )}
    </div>
  )
}
