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

function renderApp(applications: Partial<ApplicationDetail>[], path = '/board'): void {
  window.api = createFakeApi(applications)
  router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <Provider store={createStore()}>
      <RouterProvider router={router} />
    </Provider>
  )
}

function companiesIn(stage: string): string[] {
  const column = screen.getByRole('region', { name: stage, hidden: true })
  return within(column)
    .queryAllByRole('article', { hidden: true })
    .map((card) => card.querySelector('button span')!.textContent)
}

async function chooseFromMenu(company: string, item: string): Promise<void> {
  await user.click(await screen.findByRole('button', { name: `${company} 的操作` }))
  await user.click(await screen.findByRole('menuitem', { name: item }))
}

async function openDetail(name: RegExp): Promise<HTMLElement> {
  await user.click(await screen.findByRole('button', { name }))
  await screen.findByRole('button', { name: '編輯' })
  return screen.getByRole('dialog')
}

afterEach(() => {
  act(() => void toast.dismiss())
})

const ACME = { id: 1, company: 'Acme', title: 'Engineer', stage: 'saved' } as const
const GLOBEX = { id: 2, company: 'Globex', title: 'Designer', stage: 'saved' } as const
const INITECH = { id: 3, company: 'Initech', title: 'Engineer', stage: 'applied' } as const

describe('board', () => {
  it('should move the card to the top of the stage when a stage is chosen in the menu', async () => {
    renderApp([ACME, GLOBEX, INITECH])
    await chooseFromMenu('Acme', '已投遞')
    await waitFor(() => expect(companiesIn('已投遞')).toEqual(['Acme', 'Initech']))
    expect(companiesIn('收藏')).toEqual(['Globex'])
  })

  it('should reorder the stage when moving down in the menu', async () => {
    renderApp([ACME, GLOBEX])
    await chooseFromMenu('Acme', '下移')
    await waitFor(() => expect(companiesIn('收藏')).toEqual(['Globex', 'Acme']))
  })

  it('should not move the card when choosing an outcome is cancelled', async () => {
    renderApp([ACME])
    const move = vi.spyOn(window.api.applications, 'move')
    await chooseFromMenu('Acme', '已結束')
    await user.click(await screen.findByRole('button', { name: '取消' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(companiesIn('收藏')).toEqual(['Acme'])
    expect(move).not.toHaveBeenCalled()
  })

  it('should close the application when an outcome is confirmed', async () => {
    renderApp([ACME])
    await chooseFromMenu('Acme', '已結束')
    await user.click(await screen.findByRole('radio', { name: '無回音' }))
    await user.click(screen.getByRole('button', { name: '移到已結束' }))

    await waitFor(() => expect(companiesIn('收藏')).toEqual([]))
    expect(companiesIn('已結束')).toEqual(['Acme'])
    expect(screen.getByText('無回音')).toBeInTheDocument()
  })

  it('should restore the original position when a move is undone', async () => {
    renderApp([GLOBEX, ACME, INITECH])
    await chooseFromMenu('Acme', '已投遞')
    await user.click(await screen.findByRole('button', { name: '復原' }))
    await waitFor(() => expect(companiesIn('收藏')).toEqual(['Globex', 'Acme']))
    expect(companiesIn('已投遞')).toEqual(['Initech'])
  })

  it('should return the card and show the error when a move fails', async () => {
    renderApp([ACME])
    window.api.applications.move = () => Promise.reject(new Error('Disk failure'))
    await chooseFromMenu('Acme', '已投遞')
    expect(await screen.findByText('Disk failure')).toBeInTheDocument()
    await waitFor(() => expect(companiesIn('收藏')).toEqual(['Acme']))
  })

  it('given a keyword, when the board is filtered, then only matches are shown and reordering is disabled', async () => {
    renderApp([ACME, { ...GLOBEX, title: 'Engineer' }, { ...INITECH, title: 'Designer' }])
    await user.type(await screen.findByRole('searchbox'), ' ENGINEER ')
    expect(companiesIn('收藏')).toEqual(['Acme', 'Globex'])
    expect(companiesIn('已投遞')).toEqual([])
    expect(screen.getAllByText('無符合結果')).toHaveLength(4)

    await user.click(screen.getByRole('button', { name: 'Acme 的操作' }))
    expect(await screen.findByRole('menuitem', { name: '下移' })).toHaveAttribute(
      'aria-disabled',
      'true'
    )
  })

  it('given the closed column is collapsed, when a keyword matches a closed application, then it is shown until the search is cleared', async () => {
    renderApp([{ ...ACME, stage: 'closed', outcome: 'ghosted' }, GLOBEX])
    await user.click(await screen.findByRole('button', { name: '收合已結束' }))
    expect(companiesIn('已結束')).toEqual([])

    await user.type(screen.getByRole('searchbox'), 'acme')
    expect(companiesIn('已結束')).toEqual(['Acme'])

    await user.click(screen.getByRole('button', { name: '清除搜尋' }))
    expect(screen.getByRole('button', { name: '展開已結束，1 筆' })).toBeInTheDocument()
  })

  it('should offer a retry when the applications cannot be loaded', async () => {
    window.api = createFakeApi([ACME])
    const { list } = window.api.applications
    window.api.applications.list = () => Promise.reject(new Error('Disk failure'))
    render(
      <Provider store={createStore()}>
        <RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/board'] })} />
      </Provider>
    )
    expect(await screen.findByText('Disk failure')).toBeInTheDocument()

    window.api.applications.list = list
    await user.click(screen.getByRole('button', { name: '重試' }))
    await waitFor(() => expect(companiesIn('收藏')).toEqual(['Acme']))
  })
})

describe('creating an application', () => {
  it('should show the new card when the form is submitted from the empty board', async () => {
    renderApp([])
    await user.click(await screen.findByRole('button', { name: '新增應徵' }))
    await user.type(await screen.findByRole('combobox', { name: /^公司/ }), 'Acme')
    await user.type(screen.getByRole('textbox', { name: /^職稱/ }), 'Engineer{Enter}')
    await waitFor(() => expect(companiesIn('收藏')).toEqual(['Acme']))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('should open the form when the shortcut is pressed on another page', async () => {
    renderApp([], '/about')
    await user.keyboard('{Control>}n{/Control}')
    expect(await screen.findByRole('dialog', { name: '新增應徵' })).toBeInTheDocument()
  })

  it('should still save when the application is a possible duplicate', async () => {
    renderApp([ACME])
    await screen.findByRole('button', { name: /^Acme ?Engineer/ })
    await user.keyboard('{Control>}n{/Control}')
    await user.type(await screen.findByRole('combobox', { name: /^公司/ }), 'acme{Tab}')
    await user.type(screen.getByRole('textbox', { name: /^職稱/ }), 'engineer')
    expect(screen.getByText('已有相同公司與職稱的應徵，仍可新增。')).toBeInTheDocument()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(companiesIn('收藏')).toEqual(['acme', 'Acme']))
  })

  it('should keep the input when saving fails', async () => {
    renderApp([])
    window.api.applications.create = () => Promise.reject(new Error('Disk failure'))
    await user.click(await screen.findByRole('button', { name: '新增應徵' }))
    await user.type(await screen.findByRole('combobox', { name: /^公司/ }), 'Acme')
    await user.type(screen.getByRole('textbox', { name: /^職稱/ }), 'Engineer{Enter}')
    expect(await screen.findByText('Disk failure')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /^職稱/ })).toHaveValue('Engineer')
  })
})

describe('board address', () => {
  function findColumn(stage: string): Promise<HTMLElement> {
    return screen.findByRole('region', { name: stage })
  }

  it('should be reachable from the navigation', async () => {
    renderApp([ACME], '/about')
    await user.click(screen.getByRole('link', { name: '看板' }))
    expect(await findColumn('收藏')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/board')
    expect(screen.getByRole('link', { name: '看板' })).toHaveAttribute('aria-current', 'page')
  })

  it.each([
    ['with cards', 'saved', '收藏'],
    ['without cards', 'offer', 'Offer']
  ])(
    'given a link to a stage %s, when the board opens, then the column is focused and briefly highlighted',
    async (_, stage, label) => {
      renderApp([ACME], `/board?stage=${stage}`)
      const column = await findColumn(label)
      expect(within(column).getByRole('heading', { name: label })).toHaveFocus()
      expect(column).toHaveAttribute('data-highlighted')
      expect(document.querySelectorAll('[data-highlighted]')).toHaveLength(1)

      await waitFor(() => expect(column).not.toHaveAttribute('data-highlighted'), { timeout: 3000 })
      expect(within(column).getByRole('heading', { name: label })).toHaveFocus()
    }
  )

  it('should not highlight a column when the stage in the address is unknown', async () => {
    renderApp([ACME], '/board?stage=unknown')
    await findColumn('收藏')
    await waitFor(() => expect(router.state.location.search).toBe(''))
    expect(document.querySelector('[data-highlighted]')).toBeNull()
    expect(document.body).toHaveFocus()
  })

  it('should remove only the stage from the address when the board has opened', async () => {
    renderApp([ACME], '/board?stage=saved&status=deciding')
    await findColumn('收藏')
    await waitFor(() => expect(router.state.location.search).toBe('?status=deciding'))
  })

  it('should not highlight the column again when returning to the board', async () => {
    renderApp([ACME], '/board?stage=saved')
    await findColumn('收藏')
    await waitFor(() => expect(router.state.location.search).toBe(''))
    await act(() => router.navigate('/about'))
    await act(() => router.navigate(-1))
    expect(await findColumn('收藏')).not.toHaveAttribute('data-highlighted')
  })
})

describe('application detail', () => {
  it('should open the panel when the address contains an application', async () => {
    renderApp([ACME], '/about?application=1')
    expect(await screen.findByRole('dialog', { name: 'Acme' })).toBeInTheDocument()
  })

  it('should update the card and the panel when changes are saved', async () => {
    renderApp([ACME])
    await openDetail(/^Acme ?Engineer/)
    await user.click(screen.getByRole('button', { name: '編輯' }))
    const title = await screen.findByRole('textbox', { name: /^職稱/ })
    await user.clear(title)
    await user.type(title, 'Architect{Enter}')

    expect(await screen.findByRole('button', { name: '編輯' })).toBeInTheDocument()
    expect(within(screen.getByRole('dialog')).getByText('Architect')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(await screen.findByRole('button', { name: /^Acme ?Architect/ })).toBeInTheDocument()
  })

  it('should ask before closing when there are unsaved changes', async () => {
    renderApp([ACME])
    await openDetail(/^Acme ?Engineer/)
    await user.click(screen.getByRole('button', { name: '編輯' }))
    await user.type(await screen.findByRole('textbox', { name: /^職稱/ }), ' II')

    await user.keyboard('{Escape}')
    await user.click(await screen.findByRole('button', { name: '繼續編輯' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByRole('textbox', { name: /^職稱/ })).toHaveValue('Engineer II')

    await user.click(screen.getByRole('button', { name: '關閉' }))
    await user.click(await screen.findByRole('button', { name: '放棄修改' }))
    expect(await screen.findByRole('button', { name: /^Acme ?Engineer/ })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('should close the panel and remove the card when the application is deleted', async () => {
    renderApp([ACME, GLOBEX])
    await openDetail(/^Acme ?Engineer/)
    await user.click(screen.getByRole('button', { name: '刪除' }))
    const confirmation = await screen.findByRole('alertdialog')
    await user.click(within(confirmation).getByRole('button', { name: '刪除' }))

    await waitFor(() => expect(companiesIn('收藏')).toEqual(['Globex']))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
