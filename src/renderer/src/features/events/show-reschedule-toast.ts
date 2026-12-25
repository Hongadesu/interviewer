import { toast } from 'sonner'
import type { EventSchedule, EventSummary } from '@shared/events'
import { formatSchedule } from './event-time'

export interface RescheduleToastOptions {
  event: Pick<EventSummary, 'id' | 'company'>
  schedule: EventSchedule
  onUndo: () => void
}

export function getRescheduleToastId(eventId: number): string {
  return `reschedule-${eventId}`
}

export function showRescheduleToast({ event, schedule, onUndo }: RescheduleToastOptions): void {
  toast(`${event.company} 已改期`, {
    // Replaces the previous toast, whose undo would skip a step.
    id: getRescheduleToastId(event.id),
    description: formatSchedule(schedule),
    duration: 8000,
    action: { label: '復原', onClick: onUndo }
  })
}
