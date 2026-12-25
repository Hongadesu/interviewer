import { getEventTitle } from '@shared/event-labels'
import type { EventStatus, EventSummary, InterviewFormat, InterviewResult } from '@shared/events'

export { EVENT_TYPE_LABELS, getEventTitle } from '@shared/event-labels'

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

export function describeConflicts(conflicts: readonly EventSummary[]): string {
  return `與 ${conflicts.map((item) => `${item.company} ${getEventTitle(item)}`).join('、')} 衝突`
}
