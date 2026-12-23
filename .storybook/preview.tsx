import '../src/renderer/src/assets/main.css'
import { withThemeByClassName } from '@storybook/addon-themes'
import type { Preview } from '@storybook/react-vite'

const preview: Preview = {
  tags: ['autodocs'],
  parameters: {
    // Fail story tests on accessibility violations.
    a11y: { test: 'error' }
  },
  decorators: [
    withThemeByClassName({
      themes: { light: '', dark: 'dark' },
      defaultTheme: 'light'
    })
  ]
}

export default preview
