import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { toast } from 'sonner'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ApplicationDetail } from '@shared/applications'
import { routes } from '@/app/router'
import { createStore } from '@/app/store'
import { createFakeApi } from '@/test/fake-api'

const user = userEvent.setup()
let router: ReturnType<typeof createMemoryRouter>

const ACME = { id: 1, company: 'Acme', title: 'Engineer', stage: 'saved' } as const

function renderApp(applications: Partial<ApplicationDetail>[] = [], path = '/'): void {
  window.api = createFakeApi(applications)
  router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <Provider store={createStore()}>
      <RouterProvider router={router} />
    </Provider>
  )
}

function getPath(): string {
  return router.state.location.pathname
}

async function openGuides(): Promise<void> {
  await user.click(await screen.findByRole('button', { name: '需要幫忙嗎？' }))
  await screen.findByRole('dialog', { name: '想從哪裡開始？' })
}

async function choose(name: RegExp): Promise<void> {
  await openGuides()
  await user.click(screen.getByRole('button', { name }))
}

function getHighlighted(): Element | null {
  return document.querySelector('[data-guide-highlight]')
}

async function expectGuide(target: Element | null, hint: RegExp): Promise<void> {
  expect(target).not.toBeNull()
  await waitFor(() => expect(getHighlighted()).toBe(target))
  expect(screen.getByRole('note')).toHaveTextContent(hint)
}

async function expectNoGuide(): Promise<void> {
  await waitFor(() => expect(screen.queryByRole('note')).not.toBeInTheDocument())
  expect(getHighlighted()).toBeNull()
}

async function createApplication(company = 'Globex'): Promise<void> {
  const dialog = await screen.findByRole('dialog', { name: '新增應徵' })
  await user.type(within(dialog).getByRole('combobox', { name: /公司/ }), company)
  await user.type(within(dialog).getByRole('textbox', { name: /職稱/ }), 'Designer')
  await user.click(within(dialog).getByRole('button', { name: '新增' }))
}

function getCreateButton(): HTMLElement {
  return within(screen.getAllByRole('banner')[0]).getByRole('button', { name: '新增應徵' })
}

function getFirstCreateButton(): HTMLElement {
  return within(screen.getByRole('main')).getByRole('button', { name: '新增應徵' })
}

afterEach(() => {
  act(() => void toast.dismiss())
})

describe('choosing a guide', () => {
  it('should return focus to the help button when nothing is chosen', async () => {
    renderApp()
    await openGuides()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: '需要幫忙嗎？' })).toHaveFocus()
    await expectNoGuide()
  })

  it.each(['/', '/board'])(
    'should offer the guides on %s when there is no application',
    async (path) => {
      renderApp([], path)
      await user.click(await screen.findByRole('button', { name: '看看怎麼使用' }))
      expect(await screen.findByRole('dialog', { name: '想從哪裡開始？' })).toBeInTheDocument()
    }
  )

  it('should explain the failure and allow a retry when the applications cannot be checked', async () => {
    renderApp([ACME])
    await openGuides()
    vi.spyOn(window.api.applications, 'list').mockRejectedValueOnce(new Error('Disk failure'))
    await user.click(screen.getByRole('button', { name: /^記錄應徵資訊/ }))
    expect(await screen.findByText(/無法讀取目前的應徵/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '重試' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await expectGuide(getCreateButton(), /從這裡新增應徵/)
  })
})

describe('recording an application', () => {
  it('should point out the button of the empty page when there is no application', async () => {
    renderApp([], '/settings')
    await choose(/^記錄應徵資訊/)
    await screen.findByText('從第一個職缺開始')
    await expectGuide(getFirstCreateButton(), /從這裡新增應徵/)
    expect(getPath()).toBe('/')
    expect(getFirstCreateButton()).toHaveFocus()

    await user.keyboard('{Enter}')
    await createApplication()
    expect(await screen.findByText('已新增 Globex')).toBeInTheDocument()
    await expectNoGuide()
  })

  it('should point out the button in the header when an application exists', async () => {
    renderApp([ACME], '/board')
    await choose(/^記錄應徵資訊/)
    await waitFor(() => expect(getPath()).toBe('/'))
    await expectGuide(getCreateButton(), /從這裡新增應徵/)
  })

  it('should show the hint again when the form is cancelled', async () => {
    renderApp()
    await choose(/^記錄應徵資訊/)
    await screen.findByRole('note')
    await user.click(getFirstCreateButton())
    const dialog = await screen.findByRole('dialog')
    await expectNoGuide()

    await user.click(within(dialog).getByRole('button', { name: '取消' }))
    await expectGuide(getFirstCreateButton(), /從這裡新增應徵/)
  })

  it('should keep the shortcut for creating applications when the hint is shown', async () => {
    renderApp([ACME])
    await choose(/^記錄應徵資訊/)
    await screen.findByRole('note')
    await user.keyboard('{Control>}n{/Control}')
    await createApplication()
    await expectNoGuide()
  })

  it.each([
    ['Escape is pressed', () => user.keyboard('{Escape}')],
    ['the hint is closed', () => user.click(screen.getByRole('button', { name: '關閉提示' }))],
    ['another page is opened', () => user.click(screen.getByRole('link', { name: '關於' }))]
  ])('should stop when %s', async (_, leave) => {
    renderApp([ACME])
    await choose(/^記錄應徵資訊/)
    await screen.findByRole('note')
    await leave()
    await expectNoGuide()

    await user.click(screen.getByRole('link', { name: '今天' }))
    await expectNoGuide()
  })
})
