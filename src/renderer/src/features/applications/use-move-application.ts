import { useCallback } from 'react'
import { toast } from 'sonner'
import type { ApplicationSummary, MoveApplicationInput, StagePlacement } from '@shared/applications'
import { useMoveApplicationMutation, useUndoMoveApplicationMutation } from '@/app/api'
import { getErrorMessage } from '@/lib/error-message'
import { showMoveToast } from './show-move-toast'

export type MoveApplication = (
  application: ApplicationSummary,
  placement: StagePlacement,
  index?: number
) => Promise<void>

export function useMoveApplication(): MoveApplication {
  const [move] = useMoveApplicationMutation()
  const [undoMove] = useUndoMoveApplicationMutation()

  return useCallback(
    async ({ id, company }, placement, index) => {
      const input: MoveApplicationInput = { ...placement, id, index }
      const { data, error } = await move(input)
      if (error) {
        toast.error(getErrorMessage(error))
        return
      }
      const { stageChangeId } = data
      if (stageChangeId === null) return

      showMoveToast({
        applicationId: id,
        company,
        stage: placement.stage,
        onUndo: async () => {
          const result = await undoMove({ applicationId: id, stageChangeId })
          if (result.error) toast.error(getErrorMessage(result.error))
        }
      })
    },
    [move, undoMove]
  )
}
