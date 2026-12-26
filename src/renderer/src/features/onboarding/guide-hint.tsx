import { useEffect, useId, useRef } from 'react'
import { Tooltip } from '@base-ui/react/tooltip'
import { XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

const HIGHLIGHT_ATTRIBUTE = 'data-guide-highlight'

export interface GuideHintProps {
  /** The element to point out; nothing is shown without it. */
  target: Element | null
  /** Hides the hint for a moment, for example while a dialog is open. */
  isHidden?: boolean
  text: string
  side?: Tooltip.Positioner.Props['side']
  onClose: () => void
}

/** Outlines an element and explains it, without blocking the rest of the page. */
export function GuideHint({
  target,
  isHidden = false,
  text,
  side = 'bottom',
  onClose
}: GuideHintProps): React.JSX.Element {
  const textId = useId()
  const focusedTarget = useRef<Element>(null)
  const isOpen = target !== null && !isHidden

  useEffect(() => {
    if (!isOpen) return
    const control = target.matches('button') ? target : target.querySelector('button')
    target.setAttribute(HIGHLIGHT_ATTRIBUTE, '')
    control?.setAttribute('aria-describedby', textId)
    return () => {
      target.removeAttribute(HIGHLIGHT_ATTRIBUTE)
      control?.removeAttribute('aria-describedby')
    }
  }, [isOpen, target, textId])

  useEffect(() => {
    // Focus moves only once, because it returns by itself after closing a dialog.
    if (!isOpen || focusedTarget.current === target) return
    focusedTarget.current = target
    const control = target.matches('button') ? target : target.querySelector('button')
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    control?.focus({ preventScroll: true })
  }, [isOpen, target])

  return (
    // Unlike a popover, a tooltip leaves focus alone, so the page stays fully usable.
    <Tooltip.Root
      open={isOpen}
      onOpenChange={(open, { reason }) => !open && reason === 'escape-key' && onClose()}
    >
      <Tooltip.Portal>
        <Tooltip.Positioner anchor={target} side={side} sideOffset={10} className="isolate z-50">
          <Tooltip.Popup
            role="note"
            className="flex w-64 items-start gap-2.5 rounded-lg bg-popover p-3 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10"
          >
            <p id={textId} className="min-w-0 flex-1 text-balance">
              {text}
            </p>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="關閉提示"
              className="-mt-0.5 -mr-1"
              onClick={onClose}
            >
              <XIcon />
            </Button>
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
