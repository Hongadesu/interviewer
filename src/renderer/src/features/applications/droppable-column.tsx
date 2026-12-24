import { useEffect, useRef, useState } from 'react'
import { dropTargetForElements } from '@atlaskit/pragmatic-drag-and-drop/element/adapter'
import type { ApplicationSummary } from '@shared/applications'
import { BoardColumn, type BoardColumnProps } from './board-column'
import { getDraggedApplication } from './dragged-application'
import { getDropIndex, getDropIndicator, type DropIndicator } from './drop-index'

export interface DroppableColumnProps extends Omit<
  BoardColumnProps,
  'children' | 'count' | 'isDropTarget' | 'ref'
> {
  applications: ApplicationSummary[]
  /** When false, cards from other stages go to the top and reordering is disabled. */
  canReorder: boolean
  /** `index` is omitted when the drop has no specific position. */
  onDropApplication: (application: ApplicationSummary, index?: number) => void
  renderCard: (
    application: ApplicationSummary,
    index: number,
    dropEdge?: DropIndicator['edge']
  ) => React.ReactNode
}

export function DroppableColumn({
  applications,
  canReorder,
  onDropApplication,
  renderCard,
  ...columnProps
}: DroppableColumnProps): React.JSX.Element {
  const ref = useRef<HTMLElement>(null)
  const [isDropTarget, setIsDropTarget] = useState(false)
  const [indicator, setIndicator] = useState<DropIndicator | null>(null)
  const { stage, isCollapsed = false } = columnProps
  const hasPosition = canReorder && !isCollapsed

  useEffect(() => {
    const element = ref.current!
    const ids = applications.map(({ id }) => id)

    function findIndex(draggedId: number, pointerY: number): number | undefined {
      if (!hasPosition) return undefined
      const cards = [...element.querySelectorAll('li')].map((item, position) => {
        const { top, height } = item.getBoundingClientRect()
        return { id: ids[position], top, height }
      })
      return getDropIndex(cards, draggedId, pointerY)
    }

    function updateIndicator(data: Record<string, unknown>, pointerY: number): void {
      const { id } = getDraggedApplication(data)
      const index = findIndex(id, pointerY)
      const next = index === undefined ? null : getDropIndicator(ids, id, index)
      setIndicator((current) =>
        current?.id === next?.id && current?.edge === next?.edge ? current : next
      )
    }

    function reset(): void {
      setIsDropTarget(false)
      setIndicator(null)
    }

    return dropTargetForElements({
      element,
      canDrop: ({ source }) => hasPosition || getDraggedApplication(source.data).stage !== stage,
      onDragEnter: ({ source, location }) => {
        setIsDropTarget(true)
        updateIndicator(source.data, location.current.input.clientY)
      },
      onDrag: ({ source, location }) =>
        updateIndicator(source.data, location.current.input.clientY),
      onDragLeave: reset,
      onDrop: ({ source, location }) => {
        reset()
        const application = getDraggedApplication(source.data)
        const index = findIndex(application.id, location.current.input.clientY)
        if (application.stage === stage && index === ids.indexOf(application.id)) return
        onDropApplication(application, index)
      }
    })
  }, [applications, hasPosition, stage, onDropApplication])

  return (
    <BoardColumn {...columnProps} ref={ref} count={applications.length} isDropTarget={isDropTarget}>
      {applications.map((application, index) =>
        renderCard(
          application,
          index,
          indicator?.id === application.id ? indicator.edge : undefined
        )
      )}
    </BoardColumn>
  )
}
