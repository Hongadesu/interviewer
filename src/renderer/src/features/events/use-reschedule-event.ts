import { useCallback } from 'react'
import { toast } from 'sonner'
import type { EventSchedule, EventSummary } from '@shared/events'
import { useUpdateEventMutation } from '@/app/api'
import { getErrorMessage } from '@/lib/error-message'
import { getRescheduleToastId, showRescheduleToast } from './show-reschedule-toast'

export type RescheduleEvent = (event: EventSummary, schedule: EventSchedule) => Promise<void>

export function useRescheduleEvent(): RescheduleEvent {
  const [update] = useUpdateEventMutation()

  return useCallback(
    async (event, schedule) => {
      const { id, applicationId, schedule: previous } = event
      const { error } = await update({ id, applicationId, changes: { schedule } })
      if (error) {
        toast.dismiss(getRescheduleToastId(id))
        toast.error(getErrorMessage(error))
        return
      }

      showRescheduleToast({
        event,
        schedule,
        onUndo: async () => {
          const result = await update({ id, applicationId, changes: { schedule: previous } })
          if (result.error) toast.error(getErrorMessage(result.error))
        }
      })
    },
    [update]
  )
}
