import type { Stage } from '@shared/applications'
import { toast } from 'sonner'
import { STAGE_LABELS } from './labels'

export interface MoveToastOptions {
  applicationId: number
  company: string
  stage: Stage
  /** Events cancelled together with the move, which undoing does not restore. */
  cancelledEventCount?: number
  onUndo: () => void
}

export function getMoveToastId(applicationId: number): string {
  return `move-${applicationId}`
}

export function showMoveToast({
  applicationId,
  company,
  stage,
  cancelledEventCount = 0,
  onUndo
}: MoveToastOptions): void {
  toast(`${company} 已移到「${STAGE_LABELS[stage]}」`, {
    // Replaces the previous toast, whose undo is no longer valid.
    id: getMoveToastId(applicationId),
    description:
      cancelledEventCount > 0 ? `已取消 ${cancelledEventCount} 個行程，復原時不會恢復` : undefined,
    duration: 8000,
    action: { label: '復原', onClick: onUndo }
  })
}
