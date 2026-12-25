import type { EventSummary } from '@shared/events'
import type { ActionStatus, Guidance, GuidanceAction, GuidanceReason } from '@shared/guidance'
import { STAGE_LABELS } from '@/features/applications/labels'
import { formatRelativeStart } from '@/features/events/event-time'
import { EVENT_TYPE_LABELS } from '@/features/events/labels'

export const ACTION_STATUS_LABELS: Record<ActionStatus, string> = {
  needs_action: '需要處理',
  deciding: '待決定',
  scheduled: '已排程',
  stale: '該追蹤',
  waiting: '等待中'
}

export function getActionLabel(action: GuidanceAction, reason: GuidanceReason): string {
  switch (action.kind) {
    case 'record_result':
      return reason.kind === 'awaiting_result' ? '更新結果' : '記錄結果'
    case 'complete':
      return '標記完成'
    case 'reschedule':
      return '改期'
    case 'cancel':
      return '取消行程'
    case 'move':
      return `${action.stage === 'saved' ? '移回' : '移到'}「${STAGE_LABELS[action.stage]}」`
    case 'close':
      return '結束應徵'
    case 'create_event':
      switch (action.type) {
        case 'interview':
          return reason.kind === 'interview_passed' ? '安排下一輪' : '安排面試'
        case 'assessment':
          return '安排測驗'
        case 'deadline':
          return '設定回覆期限'
        case 'follow_up':
          return '再等一週'
      }
  }
}

export function describeGuidance(
  { status, reason, daysSinceActivity }: Guidance,
  now: Date
): string {
  const isStale = status === 'stale'
  const quietPeriod = `${daysSinceActivity} 天沒有動靜`

  switch (reason.kind) {
    case 'event_passed':
      return describePassedEvent(reason.event)
    case 'interview_failed':
      return `${getEventName(reason.event)}未通過`
    case 'offer_without_deadline':
      return '還沒設定回覆期限'
    case 'offer_deadline':
      return `回覆期限：${formatRelativeStart(reason.event.schedule, now)}`
    case 'offer_deadline_completed':
      return '回覆期限已處理，可以記錄最後決定'
    case 'interview_before_stage':
      return describeEarlyInterview(reason.event)
    case 'event_upcoming':
      return `${getEventName(reason.event)}：${formatRelativeStart(reason.event.schedule, now)}`
    case 'interview_passed':
      return `${getEventName(reason.event)}已通過${isStale ? `，${quietPeriod}` : ''}`
    case 'awaiting_result':
      return isStale
        ? `${quietPeriod}，可以詢問${getEventName(reason.event)}的結果`
        : `等待${getEventName(reason.event)}的結果`
    case 'no_interview':
      return isStale ? `${quietPeriod}，可以詢問面試安排` : '還沒安排面試'
    case 'awaiting_reply':
      return isStale ? `${quietPeriod}，可以寄信詢問` : '等待對方回覆'
    case 'saved':
      return '考慮是否投遞'
  }
}

function describePassedEvent(event: EventSummary): string {
  const name = getEventName(event)
  switch (event.type) {
    case 'interview':
      return `${name}結束了，結果如何？`
    case 'assessment':
      return `${name}時間已過，完成了嗎？`
    case 'deadline':
      return `${name}已過，處理好了嗎？`
    case 'follow_up':
      return `${name}時間已過，有新進展嗎？`
  }
}

function describeEarlyInterview(event: EventSummary): string {
  const name = getEventName(event)
  if (event.result === 'passed') return `${name}已通過`
  return event.result === 'waiting' ? `${name}正在等結果` : `已安排${name}`
}

function getEventName({ type, title, round }: EventSummary): string {
  if (type === 'interview') return `第 ${round} 輪面試`
  return title ? `${EVENT_TYPE_LABELS[type]}「${title}」` : EVENT_TYPE_LABELS[type]
}
