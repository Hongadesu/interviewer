import type { Outcome, Stage, WorkMode } from '@shared/applications'

export const STAGE_LABELS: Record<Stage, string> = {
  saved: '收藏',
  applied: '已投遞',
  interviewing: '面試階段',
  offer: 'Offer',
  closed: '已結束'
}

export const OUTCOME_LABELS: Record<Outcome, string> = {
  accepted: '錄取並接受',
  declined: '婉拒 Offer',
  rejected: '未錄取',
  withdrawn: '主動放棄',
  ghosted: '無回音'
}

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  onsite: '現場',
  hybrid: '混合',
  remote: '遠端'
}
