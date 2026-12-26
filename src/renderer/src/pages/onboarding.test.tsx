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

const ACME = {
  id: 1,
  company: 'Acme',
  title: 'Engineer',
  stage: 'saved',
  lastActivityAt: daysAgo(3)
} as const
const GLOBEX = {
  id: 2,
  company: 'Globex',
  title: 'Designer',
  stage: 'saved',
  lastActivityAt: daysAgo(1)
} as const

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString()
}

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

function getCard(company: string): HTMLElement {
  return screen
    .getAllByRole('article', { hidden: true })
    .find((card) => card.textContent.includes(company))!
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

async function expectGuide(findTarget: () => Element, hint: RegExp): Promise<void> {
  await waitFor(() => expect(getHighlighted()).toBe(findTarget()))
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
    await expectGuide(getCreateButton, /從這裡新增應徵/)
  })
})

describe('recording an application', () => {
  it('should point out the button of the empty page when there is no application', async () => {
    renderApp([], '/settings')
    await choose(/^記錄應徵資訊/)
    await screen.findByText('從第一個職缺開始')
    await expectGuide(getFirstCreateButton, /從這裡新增應徵/)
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
    await expectGuide(getCreateButton, /從這裡新增應徵/)
  })

  it('should show the hint again when the form is cancelled', async () => {
    renderApp()
    await choose(/^記錄應徵資訊/)
    await screen.findByRole('note')
    await user.click(getFirstCreateButton())
    const dialog = await screen.findByRole('dialog')
    await expectNoGuide()

    await user.click(within(dialog).getByRole('button', { name: '取消' }))
    await expectGuide(getFirstCreateButton, /從這裡新增應徵/)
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

describe('updating the progress', () => {
  it('should point out the latest application when the board is filtered', async () => {
    renderApp([ACME, GLOBEX], '/board?status=waiting')
    await user.type(await screen.findByRole('searchbox'), 'Acme')
    await choose(/^更新進度/)
    await waitFor(() => expect(screen.getByRole('searchbox')).toHaveValue(''))
    expect(router.state.location.search).toBe('')
    await expectGuide(() => getCard('Globex'), /拖曳這張卡片/)
    expect(within(getCard('Globex')).getAllByRole('button')[0]).toHaveFocus()
  })

  it('should finish when the stage is changed in the menu', async () => {
    renderApp([ACME])
    await choose(/^更新進度/)
    await screen.findByRole('note')
    await user.click(screen.getByRole('button', { name: 'Acme 的操作' }))
    await screen.findByRole('menu')
    await expectNoGuide()

    await user.click(screen.getByRole('menuitem', { name: '已投遞' }))
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    await expectNoGuide()
    expect(getCard('Acme')).toHaveTextContent('Acme')
  })

  it('should finish when the stage is changed with a suggested step', async () => {
    renderApp([
      { ...GLOBEX, stageEnteredAt: daysAgo(9), lastActivityAt: daysAgo(9), stage: 'applied' }
    ])
    await choose(/^更新進度/)
    await screen.findByRole('note')
    await user.click(await screen.findByRole('button', { name: '下一步：Globex' }))
    await user.click(await screen.findByRole('menuitem', { name: '移到「面試階段」' }))
    await waitFor(() =>
      expect(screen.getByRole('region', { name: '面試階段' })).toContainElement(getCard('Globex'))
    )
    await expectNoGuide()
  })

  it('should show the hint again when closing the application is cancelled', async () => {
    renderApp([ACME])
    await choose(/^更新進度/)
    await screen.findByRole('note')
    await user.click(screen.getByRole('button', { name: 'Acme 的操作' }))
    await user.click(await screen.findByRole('menuitem', { name: '已結束' }))
    await user.click(await screen.findByRole('button', { name: '取消' }))
    await expectGuide(() => getCard('Acme'), /拖曳這張卡片/)
  })

  it('should stop only after confirming when the application is deleted', async () => {
    renderApp([ACME, GLOBEX])
    await choose(/^更新進度/)
    await screen.findByRole('note')

    await user.click(screen.getByRole('button', { name: 'Globex 的操作' }))
    await user.click(await screen.findByRole('menuitem', { name: '刪除' }))
    await user.click(await screen.findByRole('button', { name: '取消' }))
    await expectGuide(() => getCard('Globex'), /拖曳這張卡片/)

    await user.click(screen.getByRole('button', { name: 'Globex 的操作' }))
    await user.click(await screen.findByRole('menuitem', { name: '刪除' }))
    await user.click(await screen.findByRole('button', { name: '刪除' }))
    await waitFor(() => expect(screen.queryAllByRole('article')).toHaveLength(1))
    await expectNoGuide()
  })

  it('should stop when a search hides the application', async () => {
    renderApp([ACME, GLOBEX])
    await choose(/^更新進度/)
    await screen.findByRole('note')
    await user.type(screen.getByRole('searchbox'), 'Acme')
    await expectNoGuide()

    await user.clear(screen.getByRole('searchbox'))
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(2))
    await expectNoGuide()
  })

  it('should hide the hint while a card is dragged', async () => {
    renderApp([ACME])
    await choose(/^更新進度/)
    await screen.findByRole('note')
    act(() => void window.dispatchEvent(new Event('dragstart')))
    await expectNoGuide()
    act(() => void window.dispatchEvent(new Event('dragend')))
    await expectGuide(() => getCard('Acme'), /拖曳這張卡片/)
  })
})

describe('scheduling an interview', () => {
  it('should finish and leave the stage to the existing suggestions when an interview is saved', async () => {
    renderApp([ACME])
    await choose(/^安排面試/)
    await waitFor(() => expect(getPath()).toBe('/calendar'))
    await expectGuide(() => screen.getByRole('button', { name: '新增行程' }), /從這裡新增面試/)

    await user.click(screen.getByRole('button', { name: '新增行程' }))
    const dialog = await screen.findByRole('dialog', { name: '新增行程' })
    expect(within(dialog).getByRole('radio', { name: /面試/ })).toBeChecked()
    await user.click(within(dialog).getByRole('combobox', { name: /應徵/ }))
    await user.click(await screen.findByRole('option', { name: /Acme/ }))
    await user.click(within(dialog).getByRole('button', { name: '新增' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await expectNoGuide()

    await user.click(screen.getByRole('link', { name: '看板' }))
    expect(await screen.findByText('第 1 輪面試應在「面試階段」')).toBeInTheDocument()
  })
})

describe('guides without an active application', () => {
  it.each([
    [/^更新進度/, '/board', /拖曳這張卡片/],
    [/^安排面試/, '/calendar', /從這裡新增面試/]
  ])('should continue with %s when an application has been recorded', async (name, path, hint) => {
    renderApp()
    await choose(name)
    await expectGuide(getFirstCreateButton, /先新增一個進行中的應徵/)

    await user.click(getFirstCreateButton())
    await createApplication()
    await waitFor(() => expect(getPath()).toBe(path))
    await waitFor(() => expect(screen.getByRole('note')).toHaveTextContent(hint))
    expect(getHighlighted()).not.toBeNull()
  })
})
