import type {
  EventStatus,
  EventSummary,
  EventType,
  InterviewFormat,
  InterviewResult
} from '@shared/events'

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  interview: '面試',
  assessment: '測驗',
  deadline: '期限',
  follow_up: '追蹤'
}

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  upcoming: '即將到來',
  pending: '待處理',
  overdue: '逾期',
  completed: '已完成',
  cancelled: '已取消'
}

export const INTERVIEW_FORMAT_LABELS: Record<InterviewFormat, string> = {
  onsite: '現場',
  video: '視訊',
  phone: '電話'
}

export const INTERVIEW_LOCATION_LABELS: Record<InterviewFormat, string> = {
  onsite: '地址',
  video: '會議連結',
  phone: '電話號碼'
}

export const INTERVIEW_RESULT_LABELS: Record<InterviewResult, string> = {
  passed: '通過',
  failed: '未通過',
  waiting: '等待結果'
}

export function getEventTitle({
  type,
  title,
  round
}: Pick<EventSummary, 'type' | 'title' | 'round'>): string {
  if (type !== 'interview') return title || EVENT_TYPE_LABELS[type]
  return title ? `第 ${round} 輪 · ${title}` : `第 ${round} 輪面試`
}

export function describeConflicts(conflicts: readonly EventSummary[]): string {
  return `與 ${conflicts.map((item) => `${item.company} ${getEventTitle(item)}`).join('、')} 衝突`
}
