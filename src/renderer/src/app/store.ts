import { combineSlices, configureStore } from '@reduxjs/toolkit'
import onboardingSlice from '@/features/onboarding/onboarding-slice'
import { api } from './api'
import themeSlice from './theme-slice'

const rootReducer = combineSlices(themeSlice, onboardingSlice, api)

export type RootState = ReturnType<typeof rootReducer>

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type -- inferred from configureStore
export function createStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    middleware: (getDefault) => getDefault().concat(api.middleware),
    preloadedState
  })
}

export type AppStore = ReturnType<typeof createStore>
export type AppDispatch = AppStore['dispatch']
