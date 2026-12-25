import { useCallback } from 'react'
import { toast } from 'sonner'
import type { ApplicationSummary, MoveApplicationInput, StagePlacement } from '@shared/applications'
import { useMoveApplicationMutation, useUndoMoveApplicationMutation } from '@/app/api'
import { getErrorMessage } from '@/lib/error-message'
import { showMoveToast } from './show-move-toast'

export interface MoveOptions {
  /** Events to cancel together with closing the application. */
  cancelEventIds?: number[]
  /** Defaults to showing the message in a toast. */
  onError?: (message: string) => void
}

export type MoveApplication = (
  application: ApplicationSummary,
  placement: StagePlacement,
  index?: number,
  options?: MoveOptions
) => Promise<void>

export function useMoveApplication(): MoveApplication {
  const [move] = useMoveApplicationMutation()
  const [undoMove] = useUndoMoveApplicationMutation()

  return useCallback(
    async ({ id, company }, placement, index, options = {}) => {
      const { cancelEventIds = [], onError = (message) => toast.error(message) } = options
      const input: MoveApplicationInput = { ...placement, id, index }
      if (cancelEventIds.length > 0) input.cancelEventIds = cancelEventIds

      const { data, error } = await move(input)
      if (error) {
        onError(getErrorMessage(error)!)
        return
      }
      const { stageChangeId } = data
      if (stageChangeId === null) return

      showMoveToast({
        applicationId: id,
        company,
        stage: placement.stage,
        cancelledEventCount: cancelEventIds.length,
        onUndo: async () => {
          const result = await undoMove({ applicationId: id, stageChangeId })
          if (result.error) toast.error(getErrorMessage(result.error))
        }
      })
    },
    [move, undoMove]
  )
}
