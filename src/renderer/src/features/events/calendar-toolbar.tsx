import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from 'lucide-react'
import { EVENT_TYPES, type EventType } from '@shared/events'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CALENDAR_VIEWS, formatPeriod, shiftPeriod, type CalendarView } from './calendar-period'
import { EventTypeIcon } from './event-type-icon'
import { EVENT_TYPE_LABELS } from './labels'

const VIEW_LABELS: Record<CalendarView, string> = { month: '月', week: '週' }
const PREVIOUS_LABELS: Record<CalendarView, string> = { month: '上個月', week: '上一週' }
const NEXT_LABELS: Record<CalendarView, string> = { month: '下個月', week: '下一週' }

export interface CalendarToolbarProps {
  view: CalendarView
  /** Any date within the shown period, `YYYY-MM-DD`. */
  date: string
  today: string
  visibleTypes: EventType[]
  onViewChange: (view: CalendarView) => void
  onDateChange: (date: string) => void
  onVisibleTypesChange: (types: EventType[]) => void
  onCreate: () => void
}

export function CalendarToolbar({
  view,
  date,
  today,
  visibleTypes,
  onViewChange,
  onDateChange,
  onVisibleTypesChange,
  onCreate
}: CalendarToolbarProps): React.JSX.Element {
  function toggleType(type: EventType): void {
    onVisibleTypesChange(
      EVENT_TYPES.filter((item) => visibleTypes.includes(item) !== (item === type))
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex items-center gap-1">
        <Button variant="outline" onClick={() => onDateChange(today)}>
          今天
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={PREVIOUS_LABELS[view]}
          onClick={() => onDateChange(shiftPeriod(date, view, -1))}
        >
          <ChevronLeftIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={NEXT_LABELS[view]}
          onClick={() => onDateChange(shiftPeriod(date, view, 1))}
        >
          <ChevronRightIcon />
        </Button>
        <h1 aria-live="polite" className="ml-1 text-base font-medium tabular-nums">
          {formatPeriod(date, view)}
        </h1>
      </div>
      <div className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2">
        <div role="group" aria-label="顯示的行程類型" className="flex gap-1">
          {EVENT_TYPES.map((type) => {
            const isVisible = visibleTypes.includes(type)
            return (
              <Button
                key={type}
                variant={isVisible ? 'secondary' : 'ghost'}
                size="sm"
                aria-pressed={isVisible}
                className={cn(!isVisible && 'text-muted-foreground line-through')}
                onClick={() => toggleType(type)}
              >
                <EventTypeIcon type={type} className={cn(!isVisible && 'text-current')} />
                {EVENT_TYPE_LABELS[type]}
              </Button>
            )
          })}
        </div>
        <div role="group" aria-label="檢視" className="flex rounded-lg border p-0.5">
          {CALENDAR_VIEWS.map((item) => (
            <Button
              key={item}
              variant={item === view ? 'secondary' : 'ghost'}
              size="sm"
              aria-pressed={item === view}
              className={cn('h-6.5', item !== view && 'text-muted-foreground')}
              onClick={() => onViewChange(item)}
            >
              {VIEW_LABELS[item]}
            </Button>
          ))}
        </div>
        <Button onClick={onCreate}>
          <PlusIcon />
          新增行程
        </Button>
      </div>
    </div>
  )
}
