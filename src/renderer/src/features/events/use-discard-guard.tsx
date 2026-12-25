import { useCallback, useState } from 'react'
import { DiscardChangesDialog } from '@/features/applications/discard-changes-dialog'

export interface DiscardGuard {
  onDirtyChange: (isDirty: boolean) => void
  /** Closes right away, or asks first when there are unsaved changes. */
  requestClose: () => void
  /** Closes without asking, for example after saving. */
  close: () => void
  /** Must be rendered inside the guarded dialog so that both dialogs stack correctly. */
  confirmation: React.ReactNode
}

export function useDiscardGuard(onClose: () => void): DiscardGuard {
  const [isDirty, setIsDirty] = useState(false)
  const [isAsking, setIsAsking] = useState(false)

  function close(): void {
    setIsDirty(false)
    setIsAsking(false)
    onClose()
  }

  return {
    onDirtyChange: useCallback((next: boolean) => setIsDirty(next), []),
    requestClose: () => (isDirty ? setIsAsking(true) : close()),
    close,
    confirmation: (
      <DiscardChangesDialog
        open={isAsking}
        onDiscard={close}
        onKeepEditing={() => setIsAsking(false)}
      />
    )
  }
}
