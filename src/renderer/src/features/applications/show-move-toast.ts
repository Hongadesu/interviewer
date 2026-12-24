import type { Stage } from '@shared/applications'
import { toast } from 'sonner'
import { STAGE_LABELS } from './labels'

export interface MoveToastOptions {
  applicationId: number
  company: string
  stage: Stage
  onUndo: () => void
}

export function getMoveToastId(applicationId: number): string {
  return `move-${applicationId}`
}

export function showMoveToast({ applicationId, company, stage, onUndo }: MoveToastOptions): void {
  toast(`${company} 已移到「${STAGE_LABELS[stage]}」`, {
    // Replaces the previous toast, whose undo is no longer valid.
    id: getMoveToastId(applicationId),
    duration: 8000,
    action: { label: '復原', onClick: onUndo }
  })
}
