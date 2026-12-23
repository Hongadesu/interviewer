import { createSlice } from '@reduxjs/toolkit'

export type Theme = 'light' | 'dark'

const themeSlice = createSlice({
  name: 'theme',
  initialState: { value: 'light' as Theme },
  reducers: {
    themeToggled: (state) => {
      state.value = state.value === 'dark' ? 'light' : 'dark'
    }
  },
  selectors: {
    selectTheme: (state) => state.value
  }
})

export const { themeToggled } = themeSlice.actions
export const { selectTheme } = themeSlice.selectors
export default themeSlice
