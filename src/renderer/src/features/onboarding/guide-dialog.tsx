import { BriefcaseBusinessIcon, CalendarPlusIcon, KanbanIcon, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { FieldError } from '@/components/ui/field'
import { GUIDE_IDS, type GuideId } from './guides'

const OPTIONS: Record<GuideId, { icon: LucideIcon; title: string; description: string }> = {
  record: {
    icon: BriefcaseBusinessIcon,
    title: '記錄應徵資訊',
    description: '存下公司和職稱，其他之後再補'
  },
  progress: {
    icon: KanbanIcon,
    title: '更新進度',
    description: '把應徵移到目前的階段'
  },
  schedule: {
    icon: CalendarPlusIcon,
    title: '安排面試',
    description: '記下時間，並檢查有沒有衝突'
  }
}

export interface GuideDialogProps {
  open: boolean
  /** Guides that need an active application first; choosing one starts with recording it. */
  unavailable?: readonly GuideId[]
  isChecking?: boolean
  error?: string
  /** Set to `false` when a guide moves focus elsewhere. */
  returnsFocus?: boolean
  onSelect: (id: GuideId) => void
  onRetry: () => void
  onClose: () => void
}

export function GuideDialog({
  open,
  unavailable = [],
  isChecking = false,
  error,
  returnsFocus = true,
  onSelect,
  onRetry,
  onClose
}: GuideDialogProps): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md" finalFocus={returnsFocus ? undefined : false}>
        <DialogHeader>
          <DialogTitle>想從哪裡開始？</DialogTitle>
          <DialogDescription>選一項，我們會帶你到要操作的地方。</DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-2">
          {GUIDE_IDS.map((id) => {
            const { icon: Icon, title, description } = OPTIONS[id]
            return (
              <li key={id}>
                <Button
                  variant="outline"
                  className="h-auto w-full items-start justify-start gap-3 p-3 text-left whitespace-normal aria-disabled:opacity-50"
                  focusableWhenDisabled
                  disabled={isChecking}
                  onClick={() => onSelect(id)}
                >
                  <Icon aria-hidden className="mt-0.5" />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span>{title}</span>
                    <span className="font-normal text-muted-foreground">{description}</span>
                    {unavailable.includes(id) && (
                      <span className="text-xs font-normal">
                        需要先有一個進行中的應徵，會先帶你新增
                      </span>
                    )}
                  </span>
                </Button>
              </li>
            )
          })}
        </ul>
        <p role="status" className="text-sm text-muted-foreground empty:hidden">
          {isChecking && '檢查中…'}
        </p>
        {error && !isChecking && (
          <div className="flex items-center justify-between gap-4">
            <FieldError>無法讀取目前的應徵：{error}</FieldError>
            <Button variant="outline" size="sm" onClick={onRetry}>
              重試
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
