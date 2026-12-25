// Blocks the first paint so that a saved dark theme does not flash light.
// The key matches STORAGE_KEY in src/app/theme-slice.ts.
document.documentElement.classList.toggle('dark', localStorage.getItem('theme') === 'dark')
