import type { ApplicationSummary, Stage } from '@shared/applications'
import type { EventSummary } from '@shared/events'
import { getGuidance, type Guidance } from '@shared/guidance'
import { buildApplication } from '@/features/applications/story-fixtures'
import { allDay, between, buildEvent, STORY_NOW } from '@/features/events/story-fixtures'

export interface GuidanceExample {
  application: ApplicationSummary
  nextEvent?: EventSummary
  guidance: Guidance
}

function example(
  stage: Stage,
  daysSinceActivity: number,
  event?: Partial<EventSummary>
): GuidanceExample {
  const enteredAt = new Date(2026, 11, 24 - daysSinceActivity, 9)
  const application = buildApplication({
    stage,
    outcome: stage === 'closed' ? 'ghosted' : null,
    stageEnteredAt: enteredAt.toISOString(),
    lastActivityAt: new Date(enteredAt.getTime() + 60_000).toISOString()
  })
  const events = event ? [buildEvent(event)] : []
  const guidance = getGuidance(application, events, STORY_NOW)!
  const isUpcoming = [null, 'scheduled', 'deciding'].includes(guidance.status)
  return { application, guidance, nextEvent: isUpcoming ? events[0] : undefined }
}

function interviewed(result: EventSummary['result'], day: number): Partial<EventSummary> {
  return {
    round: 2,
    schedule: between([12, day, 14], [12, day, 15]),
    completedAt: new Date(2026, 11, day, 16).toISOString(),
    result
  }
}

const upcoming: Partial<EventSummary> = { schedule: between([12, 28, 14], [12, 28, 15]) }

export const GUIDANCE_EXAMPLES = {
  interviewEnded: example('interviewing', 3, {
    round: 2,
    schedule: between([12, 23, 14], [12, 23, 15])
  }),
  deadlinePassed: example('saved', 3, {
    type: 'deadline',
    title: '投遞截止',
    schedule: allDay('2026-12-22')
  }),
  followUpPassed: example('applied', 9, { type: 'follow_up', schedule: allDay('2026-12-23') }),
  interviewFailed: example('interviewing', 3, interviewed('failed', 22)),
  interviewPassed: example('interviewing', 3, interviewed('passed', 22)),
  offerWithoutDeadline: example('offer', 0),
  offerDeadline: example('offer', 2, { type: 'deadline', schedule: allDay('2026-12-31') }),
  interviewBeforeStage: example('applied', 1, interviewed('passed', 23)),
  interviewWhileApplied: example('applied', 1, upcoming),
  assessmentWhileSaved: example('saved', 1, { ...upcoming, type: 'assessment', title: '線上測驗' }),
  interviewDuringOffer: example('offer', 1, upcoming),
  interviewAfterClosing: example('closed', 1, upcoming),
  interviewScheduled: example('interviewing', 3, {
    round: 2,
    schedule: between([12, 25, 14], [12, 25, 15])
  }),
  noInterview: example('interviewing', 1),
  awaitingResult: example('interviewing', 3, interviewed('waiting', 21)),
  resultOverdue: example('interviewing', 9, interviewed('waiting', 15)),
  awaitingReply: example('applied', 3),
  noReply: example('applied', 9),
  saved: example('saved', 3)
} satisfies Record<string, GuidanceExample>
