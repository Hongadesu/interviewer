import { useState } from 'react'
import type { Outcome } from '@shared/applications'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { OutcomePicker } from './outcome-picker'

export interface OutcomeDialogProps {
  open: boolean
  company: string
  onConfirm: (outcome: Outcome) => void
  onCancel: () => void
}

export function OutcomeDialog({
  open,
  company,
  onConfirm,
  onCancel
}: OutcomeDialogProps): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>結束這筆應徵</DialogTitle>
          <DialogDescription className="wrap-anywhere">{company} 的結果是？</DialogDescription>
        </DialogHeader>
        <OutcomeForm onConfirm={onConfirm} onCancel={onCancel} />
      </DialogContent>
    </Dialog>
  )
}

function OutcomeForm({
  onConfirm,
  onCancel
}: Pick<OutcomeDialogProps, 'onConfirm' | 'onCancel'>): React.JSX.Element {
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  return (
    <>
      <OutcomePicker value={outcome} onValueChange={setOutcome} />
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          取消
        </Button>
        <Button disabled={!outcome} onClick={() => outcome && onConfirm(outcome)}>
          移到已結束
        </Button>
      </DialogFooter>
    </>
  )
}
