import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { ApplicationSummary } from '@shared/applications'
import { api } from '@/app/api'
import { canStart, findRecentApplication, isActive, type GuideId } from './guides'

export interface OnboardingState {
  active: GuideId | null
  /** Continues once an application has been recorded. */
  next: GuideId | null
  /** The card to point out while updating the progress. */
  applicationId: number | null
  /** Changes whenever a guide starts, even when the same one starts again. */
  runId: number
}

const initialState: OnboardingState = { active: null, next: null, applicationId: null, runId: 0 }

const { createApplication, moveApplication, createEvent, getApplications } = api.endpoints

const onboardingSlice = createSlice({
  name: 'onboarding',
  initialState,
  reducers: {
    guideSelected: (
      state,
      { payload }: PayloadAction<{ id: GuideId; applications: ApplicationSummary[] }>
    ) => {
      const { id, applications } = payload
      if (canStart(id, applications)) start(state, id, findRecentApplication(applications)?.id)
      else {
        start(state, 'record')
        state.next = id
      }
    },
    guideStopped: stop
  },
  // The results of the API tell when a guide is done, so other features need not report it.
  extraReducers: (builder) =>
    builder
      .addMatcher(createApplication.matchFulfilled, (state, { payload }) => {
        if (state.active !== 'record') return
        if (state.next && isActive(payload)) start(state, state.next, payload.id)
        else stop(state)
      })
      .addMatcher(moveApplication.matchFulfilled, (state, { payload }) => {
        const hasChangedStage = payload.stageChangeId !== null
        if (state.active === 'progress' && hasChangedStage) stop(state)
      })
      .addMatcher(createEvent.matchFulfilled, (state) => {
        if (state.active === 'schedule') stop(state)
      })
      .addMatcher(getApplications.matchFulfilled, (state, { payload }) => {
        if (!state.active) return
        const isCardGone =
          state.active === 'progress' && !payload.some(({ id }) => id === state.applicationId)
        if (isCardGone || !canStart(state.active, payload)) stop(state)
      })
      .addMatcher(getApplications.matchRejected, (state, { meta }) => {
        // Reading from the cache also counts as rejected.
        if (!meta.condition) stop(state)
      }),
  selectors: {
    selectOnboarding: (state) => state
  }
})

function start(state: OnboardingState, id: GuideId, applicationId?: number): void {
  state.active = id
  state.next = null
  state.applicationId = id === 'progress' ? (applicationId ?? null) : null
  state.runId += 1
}

function stop(state: OnboardingState): void {
  state.active = null
  state.next = null
  state.applicationId = null
}

export const { guideSelected, guideStopped } = onboardingSlice.actions
export const { selectOnboarding } = onboardingSlice.selectors
export default onboardingSlice
