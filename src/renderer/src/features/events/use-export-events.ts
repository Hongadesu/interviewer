import { toast } from 'sonner'
import { EVENT_TYPES, type EventSummary } from '@shared/events'
import { useExportEventsMutation } from '@/app/api'
import { getErrorMessage } from '@/lib/error-message'
import { EVENT_TYPE_LABELS } from './labels'

export interface ExportEvents {
  isExporting: boolean
  exportEvents: (events: Pick<EventSummary, 'id' | 'type'>[]) => Promise<void>
}

export function useExportEvents(): ExportEvents {
  const [run, { isLoading }] = useExportEventsMutation()

  async function exportEvents(events: Pick<EventSummary, 'id' | 'type'>[]): Promise<void> {
    const { data: count, error } = await run(events.map(({ id }) => id))
    if (error) toast.error(getErrorMessage(error))
    if (!count) return

    const types = EVENT_TYPES.filter((type) => events.some((event) => event.type === type))
    toast.success(`已匯出 ${count} 個行程`, {
      description: `包含${types.map((type) => EVENT_TYPE_LABELS[type]).join('、')}。之後改期需要重新匯出。`
    })
  }

  return { isExporting: isLoading, exportEvents }
}
