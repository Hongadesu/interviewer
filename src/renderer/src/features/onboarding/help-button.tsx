import { useState } from 'react'
import { CircleHelpIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

const LABEL = '需要幫忙嗎？'

export interface HelpButtonProps {
  /** Whether the guides are shown, which keeps the label visible. */
  isOpen?: boolean
  onClick: () => void
  /** Controls to the left, which the expanding label pushes aside. */
  children?: React.ReactNode
}

export function HelpButton({
  isOpen = false,
  onClick,
  children
}: HelpButtonProps): React.JSX.Element {
  const [isHovered, setIsHovered] = useState(false)

  return (
    // Collapsing only after leaving the group keeps the other controls from moving under the pointer.
    <div className="-mr-2 flex items-center gap-2" onPointerLeave={() => setIsHovered(false)}>
      {children}
      <Button
        variant="ghost"
        aria-label={LABEL}
        aria-haspopup="dialog"
        data-expanded={isHovered || isOpen || undefined}
        className="gap-0 px-[7px]"
        onPointerEnter={() => setIsHovered(true)}
        onClick={onClick}
      >
        <CircleHelpIcon />
        {/* Zoomed in on a small window, there is no room for the label next to the navigation. */}
        <span className="grid grid-cols-[0fr] max-[36rem]:hidden opacity-0 group-focus-visible/button:grid-cols-[1fr] group-focus-visible/button:opacity-100 group-data-expanded/button:grid-cols-[1fr] group-data-expanded/button:opacity-100 motion-safe:transition-[grid-template-columns,opacity] motion-safe:duration-200">
          <span className="min-w-0 overflow-hidden">
            <span className="pl-1.5">{LABEL}</span>
          </span>
        </span>
      </Button>
    </div>
  )
}
