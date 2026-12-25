import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { toast } from 'sonner'
import { afterEach, describe, expect, it } from 'vitest'
import type { ApplicationDetail } from '@shared/applications'
import type { EventDetail } from '@shared/events'
import { toLocalDate } from '@shared/local-date'
import { routes } from '@/app/router'
import { createStore } from '@/app/store'
import { buildEventDetail } from '@/features/events/story-fixtures'
import { createFakeApi } from '@/test/fake-api'

const user = userEvent.setup()

function renderApp(events: EventDetail[] = [], path = '/board'): void {
  const application: Partial<ApplicationDetail> = {
    id: 1,
    company: 'Acme',
    title: 'Engineer',
    stage: 'interviewing',
    description: 'Build products',
    events
  }
  window.api = createFakeApi([application])
  render(
    <Provider store={createStore()}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
    </Provider>
  )
}

/** Returns a time relative to today, so that statuses do not depend on when the test runs. */
function atDay(offset: number, hour: number): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hour)
}

function buildInterview(dayOffset: number, overrides: Partial<EventDetail> = {}): EventDetail {
  return buildEventDetail({
    id: 11,
    company: 'Acme',
    schedule: {
      isAllDay: false,
      startsAt: atDay(dayOffset, 14).toISOString(),
      endsAt: atDay(dayOffset, 15).toISOString(),
      timeZone: 'Asia/Taipei'
    },
    ...overrides
  })
}

function getCard(company = 'Acme'): HTMLElement {
  return screen
    .getAllByRole('article', { hidden: true })
    .find((card) => card.textContent.includes(company))!
}

async function openCardForm(): Promise<HTMLElement> {
  await user.click(await screen.findByRole('button', { name: 'Acme 的操作' }))
  await user.click(await screen.findByRole('menuitem', { name: '新增行程' }))
  return screen.findByRole('dialog', { name: '新增行程' })
}

async function chooseEventAction(name: string): Promise<void> {
  await user.click(await screen.findByRole('button', { name: '行程的更多操作' }))
  await user.click(await screen.findByRole('menuitem', { name }))
}

async function waitForDialogToClose(name: string): Promise<void> {
  await waitFor(() => expect(screen.queryByRole('dialog', { name })).not.toBeInTheDocument())
}

afterEach(() => {
  act(() => void toast.dismiss())
})

const EVENT_PATH = '/board?application=1&event=11'

describe('creating an event', () => {
  it('should preselect the application and update the card when created from the card menu', async () => {
    renderApp()
    const form = await openCardForm()
    expect(within(form).getByRole('combobox', { name: /^應徵/ })).toHaveValue('Acme · Engineer')
    await user.click(within(form).getByRole('button', { name: '新增' }))

    await waitForDialogToClose('新增行程')
    await waitFor(() => expect(getCard()).toHaveTextContent('第 1 輪·明天 10:00'))
  })

  it('should add the event to the timeline when created from the detail', async () => {
    renderApp([], '/board?application=1')
    await user.click(await screen.findByRole('button', { name: '新增行程' }))
    const form = await screen.findByRole('dialog', { name: '新增行程' })
    await user.type(within(form).getByRole('textbox', { name: '名稱' }), 'Manager{Enter}')

    await waitForDialogToClose('新增行程')
    const timeline = await screen.findByRole('list', { name: '未完成的行程' })
    expect(timeline).toHaveTextContent('第 1 輪 · Manager')
  })

  it('should create the application together with the event when it does not exist yet', async () => {
    renderApp()
    const form = await openCardForm()
    const picker = within(form).getByRole('combobox', { name: /^應徵/ })
    await user.clear(picker)
    await user.type(picker, 'Globex')
    await user.click(await screen.findByRole('option', { name: '新增應徵「Globex」' }))
    await user.type(within(form).getByRole('textbox', { name: /^職稱/ }), 'Designer{Enter}')

    await waitForDialogToClose('新增行程')
    await waitFor(() => expect(getCard('Globex')).toHaveTextContent('第 1 輪·明天 10:00'))
    const column = screen.getByRole('region', { name: '收藏' })
    expect(column).toContainElement(getCard('Globex'))
    expect(getCard('Globex')).toHaveTextContent('第 1 輪面試應在「面試階段」')
  })

  it('should keep the input when saving fails', async () => {
    renderApp()
    window.api.events.create = () => Promise.reject(new Error('Disk failure'))
    const form = await openCardForm()
    await user.type(within(form).getByRole('textbox', { name: '名稱' }), 'Manager{Enter}')

    expect(await within(form).findByText('Disk failure')).toBeInTheDocument()
    expect(within(form).getByRole('textbox', { name: '名稱' })).toHaveValue('Manager')
  })

  it('should ask before closing when there are unsaved changes', async () => {
    renderApp()
    const form = await openCardForm()
    await user.type(within(form).getByRole('textbox', { name: '名稱' }), 'Manager')

    await user.keyboard('{Escape}')
    await user.click(await screen.findByRole('button', { name: '繼續編輯' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(within(form).getByRole('textbox', { name: '名稱' })).toHaveValue('Manager')

    await user.click(within(form).getByRole('button', { name: '取消' }))
    await user.click(await screen.findByRole('button', { name: '放棄修改' }))
    await waitForDialogToClose('新增行程')

    const reopened = await openCardForm()
    expect(within(reopened).getByRole('textbox', { name: '名稱' })).toHaveValue('')
  })

  it('should close without asking when nothing was changed', async () => {
    renderApp()
    await openCardForm()
    await user.keyboard('{Escape}')
    await waitForDialogToClose('新增行程')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})

describe('opened event', () => {
  it('should show the event, earlier notes, and the job description when the address contains an event', async () => {
    const earlier = buildInterview(-7, { id: 10, title: 'HR' })
    renderApp(
      [
        { ...earlier, interview: { ...earlier.interview!, review: 'Asked about salary' } },
        buildInterview(1, { round: 2, title: 'Manager' })
      ],
      EVENT_PATH
    )
    expect(await screen.findByRole('region', { name: '面試：第 2 輪 · Manager' })).toBeVisible()
    expect(screen.getByText('Asked about salary')).toBeVisible()
    expect(screen.getByText('Build products')).toBeVisible()
  })

  it('should show only the application when the event does not exist', async () => {
    renderApp([], '/board?application=1&event=99')
    expect(await screen.findByRole('dialog', { name: 'Acme' })).toBeInTheDocument()
    expect(await screen.findByText('Build products')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '編輯行程' })).not.toBeInTheDocument()
  })

  it('should move focus to the event when it is chosen in the timeline', async () => {
    renderApp([buildInterview(1)], '/board?application=1')
    await user.click(await screen.findByRole('button', { name: '第 1 輪面試' }))
    const region = await screen.findByRole('region', { name: '面試：第 1 輪面試' })
    await waitFor(() => expect(region.parentElement).toHaveFocus())
  })

  it('should update the card when the event is rescheduled', async () => {
    renderApp([buildInterview(1)], EVENT_PATH)
    await waitFor(() => expect(getCard()).toHaveTextContent('明天 14:00'))
    await user.click(await screen.findByRole('button', { name: '編輯行程' }))
    const form = await screen.findByRole('dialog', { name: '編輯面試' })
    fireEvent.change(within(form).getByLabelText('日期'), {
      target: { value: toLocalDate(atDay(1, 0)) }
    })
    fireEvent.change(within(form).getByLabelText('開始'), { target: { value: '16:30' } })
    await user.click(within(form).getByRole('button', { name: '儲存' }))

    await waitForDialogToClose('編輯面試')
    await waitFor(() => expect(getCard()).toHaveTextContent('明天 16:30'))
    expect(screen.getByRole('region', { name: '面試：第 1 輪面試' })).toHaveTextContent(
      '16:30–17:30'
    )
  })

  it('should show the result and review when the result is recorded', async () => {
    renderApp([buildInterview(-1)], EVENT_PATH)
    await user.click(await screen.findByRole('button', { name: '記錄結果' }))
    const form = await screen.findByRole('dialog', { name: '記錄面試結果' })
    await user.click(within(form).getByRole('radio', { name: '通過' }))
    await user.type(within(form).getByRole('textbox', { name: '回顧' }), 'Went well')
    await user.click(within(form).getByRole('button', { name: '儲存' }))

    await waitForDialogToClose('記錄面試結果')
    const region = screen.getByRole('region', { name: '面試：第 1 輪面試' })
    await waitFor(() => expect(region).toHaveTextContent('通過'))
    expect(region).toHaveTextContent('Went well')
    expect(within(region).getByRole('button', { name: '更新結果' })).toHaveFocus()
  })

  it('should leave and return to the card when the event is cancelled and restored', async () => {
    renderApp([buildInterview(1)], EVENT_PATH)
    await chooseEventAction('取消行程')
    const confirmation = await screen.findByRole('alertdialog')
    await user.click(within(confirmation).getByRole('button', { name: '取消行程' }))
    const region = screen.getByRole('region', { name: '面試：第 1 輪面試', hidden: true })
    await waitFor(() => expect(region).toHaveTextContent('已取消'))
    await waitFor(() => expect(getCard()).not.toHaveTextContent('明天'))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

    await chooseEventAction('恢復為未完成')
    await waitFor(() => expect(region).toHaveTextContent('即將到來'))
    await waitFor(() => expect(getCard()).toHaveTextContent('明天 14:00'))
  })

  it('should show an error when completing the event fails', async () => {
    renderApp(
      [buildInterview(-1, { type: 'assessment', round: null, interview: null })],
      EVENT_PATH
    )
    window.api.events.complete = () => Promise.reject(new Error('Disk failure'))
    await user.click(await screen.findByRole('button', { name: '標記完成' }))
    expect(await screen.findByText('Disk failure')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '標記完成' })).toBeEnabled()
  })

  it('should collapse the event but keep the application open when the event is deleted', async () => {
    renderApp([buildInterview(1)], EVENT_PATH)
    await chooseEventAction('刪除')
    const confirmation = await screen.findByRole('alertdialog')
    await user.click(within(confirmation).getByRole('button', { name: '刪除' }))

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: '編輯行程' })).not.toBeInTheDocument()
    )
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByRole('dialog', { name: 'Acme' })).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: '未完成的行程' })).not.toBeInTheDocument()
    const panel = screen.getByRole('dialog', { name: 'Acme' })
    await waitFor(() => expect(panel).toContainElement(document.activeElement as HTMLElement))
  })
})

describe('applications with events', () => {
  it('should not show the next event when the application is closed', async () => {
    renderApp([buildInterview(1)])
    await user.click(await screen.findByRole('button', { name: 'Acme 的操作' }))
    await user.click(await screen.findByRole('menuitem', { name: '已結束' }))
    await user.click(await screen.findByRole('radio', { name: '主動放棄' }))
    await user.click(screen.getByRole('button', { name: '移到已結束' }))
    await waitFor(() => expect(getCard()).toHaveTextContent('主動放棄'))
    expect(getCard()).not.toHaveTextContent('明天')
  })

  it('should mention the number of events when the application is about to be deleted', async () => {
    renderApp([buildInterview(-1), buildInterview(1, { id: 12 })])
    await waitFor(() => expect(getCard()).toHaveTextContent('明天'))
    await user.click(screen.getByRole('button', { name: 'Acme 的操作' }))
    await user.click(await screen.findByRole('menuitem', { name: '刪除' }))
    expect(await screen.findByRole('alertdialog')).toHaveTextContent('以及 2 個行程')
  })
})
