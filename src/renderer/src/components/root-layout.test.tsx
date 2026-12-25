import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { routes } from '@/app/router'
import { createStore } from '@/app/store'
import { createFakeApi } from '@/test/fake-api'

function openApp(): () => void {
  window.api = createFakeApi()
  return render(
    <Provider store={createStore()}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/about'] })} />
    </Provider>
  ).unmount
}

async function toggleTheme(): Promise<void> {
  await userEvent.click(screen.getByRole('button', { name: '切換主題' }))
}

beforeEach(() => localStorage.clear())

describe('theme', () => {
  it('should be light when no theme was chosen', () => {
    openApp()
    expect(document.documentElement).not.toHaveClass('dark')
  })

  it('should keep the chosen theme when the app is opened again', async () => {
    const closeDark = openApp()
    await toggleTheme()
    closeDark()
    document.documentElement.classList.remove('dark')

    const closeLight = openApp()
    expect(document.documentElement).toHaveClass('dark')
    await toggleTheme()
    closeLight()

    openApp()
    expect(document.documentElement).not.toHaveClass('dark')
  })

  it('should fall back to light when the saved theme is unknown', () => {
    localStorage.setItem('theme', 'sepia')
    openApp()
    expect(document.documentElement).not.toHaveClass('dark')
  })
})
