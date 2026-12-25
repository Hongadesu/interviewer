import { useEffect, useState } from 'react'
import { CircleHelpIcon } from 'lucide-react'
import { EVENT_TYPES, type EventType } from '@shared/events'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover'
import { EventTypeIcon } from './event-type-icon'
import { EVENT_TYPE_LABELS } from './labels'

const DESCRIPTIONS: Record<EventType, { usage: string; note?: string; time: string }> = {
  interview: { usage: '任何一輪面談', time: '必有起訖，預設 60 分鐘' },
  assessment: { usage: '筆試、線上測驗、作業時段', time: '必有起訖，預設 60 分鐘' },
  deadline: {
    usage: '投遞截止、作業繳交、Offer 回覆、補交文件',
    note: '通常由對方定下，錯過可能失去機會',
    time: '全天或指定時間點'
  },
  follow_up: {
    usage: '提醒自己主動聯絡對方',
    note: '通常沒有硬性期限',
    time: '全天或指定時間點'
  }
}

export function EventTypeHelp(): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    if (!isOpen) return

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      setIsOpen(false)
    }

    // While hovering, focus stays in the surrounding dialog, which keeps Escape from the popover.
    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [isOpen])

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        openOnHover
        delay={200}
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="行程類型說明"
            className="text-muted-foreground"
          />
        }
      >
        <CircleHelpIcon />
      </PopoverTrigger>
      <PopoverContent side="left" align="start" className="p-4">
        <PopoverTitle>該選哪一種？</PopoverTitle>
        <dl className="flex flex-col gap-3">
          {EVENT_TYPES.map((type) => {
            const { usage, note, time } = DESCRIPTIONS[type]
            return (
              <div key={type}>
                <dt className="flex items-center gap-1.5 font-medium">
                  <EventTypeIcon type={type} />
                  {EVENT_TYPE_LABELS[type]}
                </dt>
                <dd className="mt-0.5 pl-5">
                  {usage}
                  {note && <span className="block">{note}</span>}
                  <span className="block text-xs text-muted-foreground">時間：{time}</span>
                </dd>
              </div>
            )
          })}
        </dl>
      </PopoverContent>
    </Popover>
  )
}
