import type { EventSummary, EventType } from './events'

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  interview: '面試',
  assessment: '測驗',
  deadline: '期限',
  follow_up: '追蹤'
}

export function getEventTitle({
  type,
  title,
  round
}: Pick<EventSummary, 'type' | 'title' | 'round'>): string {
  if (type !== 'interview') return title || EVENT_TYPE_LABELS[type]
  return title ? `第 ${round} 輪 · ${title}` : `第 ${round} 輪面試`
}
