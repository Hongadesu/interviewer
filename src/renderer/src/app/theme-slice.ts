import { createSlice } from '@reduxjs/toolkit'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'theme'

export function saveTheme(theme: Theme): void {
  localStorage.setItem(STORAGE_KEY, theme)
}

function loadTheme(): Theme {
  return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light'
}

const themeSlice = createSlice({
  name: 'theme',
  initialState: () => ({ value: loadTheme() }),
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
