import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { draggable } from '@atlaskit/pragmatic-drag-and-drop/element/adapter'
import { disableNativeDragPreview } from '@atlaskit/pragmatic-drag-and-drop/element/disable-native-drag-preview'
import { ApplicationCard, type ApplicationCardProps } from './application-card'
import { toDragData } from './dragged-application'

interface DragPreview {
  width: number
  transform: string
}

interface PointerPosition {
  clientX: number
  clientY: number
}

export function DraggableCard(
  props: Omit<ApplicationCardProps, 'ref' | 'isDragging'>
): React.JSX.Element {
  const ref = useRef<HTMLElement>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const grabOffset = useRef({ x: 0, y: 0 })
  const [preview, setPreview] = useState<DragPreview | null>(null)
  const { application } = props

  useEffect(() => {
    const element = ref.current!

    function getTransform({ clientX, clientY }: PointerPosition): string {
      const { x, y } = grabOffset.current
      return `translate(${clientX - x}px, ${clientY - y}px)`
    }

    function followPointer(position: PointerPosition): void {
      // Written directly to avoid rendering on every frame.
      previewRef.current?.style.setProperty('transform', getTransform(position))
    }

    return draggable({
      element,
      getInitialData: () => toDragData(application),
      // Windows fades native previews wider than 280px, so the card is rendered here instead.
      onGenerateDragPreview: disableNativeDragPreview,
      onDragStart: ({ location }) => {
        const { input } = location.initial
        const { left, top, width } = element.getBoundingClientRect()
        grabOffset.current = { x: input.clientX - left, y: input.clientY - top }
        setPreview({ width, transform: getTransform(input) })
      },
      onDrag: ({ location }) => followPointer(location.current.input),
      // Entering or leaving a column replaces the `onDrag` event of that frame.
      onDropTargetChange: ({ location }) => followPointer(location.current.input),
      onDrop: () => setPreview(null)
    })
  }, [application])

  return (
    <>
      <ApplicationCard {...props} ref={ref} isDragging={preview !== null} />
      {preview &&
        createPortal(
          <div
            ref={previewRef}
            inert
            className="pointer-events-none fixed top-0 left-0 z-50 rounded-lg shadow-lg"
            style={preview}
          >
            <ApplicationCard {...props} dropEdge={undefined} />
          </div>,
          document.body
        )}
    </>
  )
}
