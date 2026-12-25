import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApplicationDetail } from '@shared/applications'
import type { EventDetail, EventType, InterviewResult } from '@shared/events'
import { toLocalDate } from '@shared/local-date'
import { routes } from '@/app/router'
import { createStore } from '@/app/store'
import { buildEventDetail } from '@/features/events/story-fixtures'
import { createFakeApi } from '@/test/fake-api'

const user = userEvent.setup()
let router: ReturnType<typeof createMemoryRouter>

function atDay(offset: number, hour = 12): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hour)
}

/** The activity follows the stage entry, like after recording a result. */
function buildAcme(
  stage: ApplicationDetail['stage'],
  days: number,
  events: EventDetail[] = []
): Partial<ApplicationDetail> {
  return {
    id: 1,
    company: 'Acme',
    title: 'Engineer',
    stage,
    stageEnteredAt: atDay(-days, 0).toISOString(),
    lastActivityAt: new Date(atDay(-days, 0).getTime() + 60_000).toISOString(),
    events
  }
}

function buildInterview(days: number, result: InterviewResult | null = null): EventDetail {
  return buildEventDetail({
    id: 11,
    company: 'Acme',
    schedule: {
      isAllDay: false,
      startsAt: atDay(days, 14).toISOString(),
      endsAt: atDay(days, 15).toISOString(),
      timeZone: 'Asia/Taipei'
    },
    completedAt: result && atDay(days, 16).toISOString(),
    result
  })
}

function buildAllDay(type: EventType, days: number, id = 12): EventDetail {
  return buildEventDetail({
    id,
    company: 'Acme',
    type,
    schedule: {
      isAllDay: true,
      startsAt: toLocalDate(atDay(days)),
      endsAt: null,
      timeZone: null
    }
  })
}

function renderApp(
  applications: Partial<ApplicationDetail>[],
  path = '/board',
  prepareApi?: () => void
): void {
  window.api = createFakeApi(applications)
  prepareApi?.()
  router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <Provider store={createStore()}>
      <RouterProvider router={router} />
    </Provider>
  )
}

function getColumn(name: string): HTMLElement {
  return screen.getByRole('region', { name, hidden: true })
}

function getCard(company = 'Acme'): HTMLElement {
  return screen
    .getAllByRole('article', { hidden: true })
    .find((card) => card.textContent.includes(company))!
}

async function chooseNextStep(name: string): Promise<void> {
  await user.click(await screen.findByRole('button', { name: '下一步：Acme' }))
  await user.click(await screen.findByRole('menuitem', { name }))
}

async function waitForDialogToClose(): Promise<void> {
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
}

afterEach(() => {
  act(() => void toast.dismiss())
  vi.useRealTimers()
})

describe('guidance on the board', () => {
  it('should lead from a passed interview to an offer deadline without opening anything by itself', async () => {
    renderApp([buildAcme('interviewing', 2, [buildInterview(-1)])])
    await chooseNextStep('記錄結果')
    const result = await screen.findByRole('dialog')
    await user.click(within(result).getByRole('radio', { name: '通過' }))
    await user.click(within(result).getByRole('button', { name: '儲存' }))
    await waitForDialogToClose()

    await waitFor(() => expect(getCard()).toHaveTextContent('第 1 輪面試已通過'))
    await chooseNextStep('移到「Offer」')
    await waitFor(() => expect(getColumn('Offer')).toContainElement(getCard()))
    await waitFor(() => expect(getCard()).toHaveTextContent('還沒設定回覆期限'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await chooseNextStep('設定回覆期限')
    const form = await screen.findByRole('dialog', { name: '新增行程' })
    expect(within(form).getByRole('radio', { name: /^期限/ })).toBeChecked()
    await user.click(within(form).getByRole('button', { name: '新增' }))
    await waitForDialogToClose()
    await waitFor(() => expect(getCard()).toHaveTextContent('回覆期限：明天'))
  })

  it.each<[string, Partial<ApplicationDetail>, string, EventType, number]>([
    [
      'the next round',
      buildAcme('interviewing', 2, [buildInterview(-1, 'passed')]),
      '安排下一輪',
      'interview',
      1
    ],
    ['another week of waiting', buildAcme('applied', 8), '再等一週', 'follow_up', 7]
  ])('should fill in the form when %s is chosen', async (_, application, action, type, days) => {
    renderApp([application])
    const create = vi.spyOn(window.api.events, 'create')
    await chooseNextStep(action)
    const form = await screen.findByRole('dialog', { name: '新增行程' })
    await user.click(within(form).getByRole('button', { name: '新增' }))

    await waitForDialogToClose()
    const { schedule, ...input } = create.mock.calls[0][0]
    expect(input).toMatchObject({ applicationId: 1, type })
    expect(toLocalDate(new Date(schedule.startsAt))).toBe(toLocalDate(atDay(days)))
    await waitFor(() => expect(getCard()).toHaveTextContent('已排程'))
  })

  it('should schedule an interview directly when it is the only step', async () => {
    renderApp([buildAcme('interviewing', 1)])
    await user.click(await screen.findByRole('button', { name: '安排面試：Acme' }))
    const form = await screen.findByRole('dialog', { name: '新增行程' })
    expect(within(form).getByRole('radio', { name: /^面試/ })).toBeChecked()
  })

  it('should move the card when a stage is suggested', async () => {
    renderApp([buildAcme('applied', 1, [buildInterview(-1, 'passed')])])
    await user.click(await screen.findByRole('button', { name: '移到「面試階段」：Acme' }))
    await waitFor(() => expect(getColumn('面試階段')).toContainElement(getCard()))
    expect(await screen.findByRole('button', { name: '復原' })).toBeInTheDocument()
  })

  it('should move the card back when it has been quiet for seven days', async () => {
    renderApp([buildAcme('applied', 7)])
    await chooseNextStep('移回「收藏」')
    await waitFor(() => expect(getColumn('收藏')).toContainElement(getCard()))
  })

  it('should complete the event when it has passed', async () => {
    renderApp([buildAcme('applied', 9, [buildAllDay('follow_up', -1)])])
    await chooseNextStep('標記完成')
    await waitFor(() => expect(getCard()).toHaveTextContent('等待中'))
  })

  it('should show the error and keep the guidance when completing fails', async () => {
    renderApp([buildAcme('applied', 9, [buildAllDay('follow_up', -1)])])
    window.api.events.complete = () => Promise.reject(new Error('Disk failure'))
    await chooseNextStep('標記完成')
    expect(await screen.findByText('Disk failure')).toBeInTheDocument()
    expect(getCard()).toHaveTextContent('需要處理')
    expect(screen.getByRole('button', { name: '下一步：Acme' })).toBeEnabled()
  })

  it('should reschedule or cancel the event when it has passed', async () => {
    renderApp([buildAcme('interviewing', 2, [buildInterview(-1)])])
    await chooseNextStep('改期')
    const form = await screen.findByRole('dialog', { name: '編輯面試' })
    expect(within(form).getByLabelText(/^日期/)).toHaveValue(toLocalDate(atDay(-1)))
    await user.click(within(form).getByRole('button', { name: '取消' }))
    await waitForDialogToClose()

    await chooseNextStep('取消行程')
    const confirmation = await screen.findByRole('alertdialog')
    await user.click(within(confirmation).getByRole('button', { name: '取消行程' }))
    await waitFor(() => expect(getCard()).toHaveTextContent('還沒安排面試'))
  })

  it('should not change anything when the dialog is closed', async () => {
    renderApp([buildAcme('interviewing', 2, [buildInterview(-1)])])
    const record = vi.spyOn(window.api.events, 'recordResult')
    await chooseNextStep('記錄結果')
    await screen.findByRole('dialog')
    await user.keyboard('{Escape}')
    await waitForDialogToClose()
    expect(record).not.toHaveBeenCalled()
    expect(getCard()).toHaveTextContent('第 1 輪面試結束了，結果如何？')
  })

  it('should derive the guidance again but keep the created event when the move is undone', async () => {
    renderApp([buildAcme('interviewing', 2, [buildInterview(-1, 'passed')])])
    await chooseNextStep('移到「Offer」')
    await chooseNextStep('設定回覆期限')
    const form = await screen.findByRole('dialog', { name: '新增行程' })
    await user.click(within(form).getByRole('button', { name: '新增' }))
    await waitForDialogToClose()

    await user.click(await screen.findByRole('button', { name: '復原' }))
    await waitFor(() => expect(getColumn('面試階段')).toContainElement(getCard()))
    await waitFor(() => expect(getCard()).toHaveTextContent('期限·明天已排程'))
  })

  it('should hide the statuses and ignore the filter when the events cannot be loaded', async () => {
    renderApp([buildAcme('applied', 9)], '/board?status=waiting', () => {
      window.api.events.list = () => Promise.reject(new Error('Disk failure'))
    })
    expect(await screen.findByRole('article')).not.toHaveTextContent('該追蹤')
    expect(screen.queryByRole('group', { name: '依狀態篩選' })).not.toBeInTheDocument()
  })
})

describe('closing an application', () => {
  it('given a failed interview, when closing is suggested, then the outcome is preselected', async () => {
    renderApp([buildAcme('interviewing', 2, [buildInterview(-1, 'failed')])])
    expect(await screen.findByText('需要處理', { selector: 'article *' })).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: '結束應徵：Acme' }))
    expect(await screen.findByRole('radio', { name: '未錄取' })).toBeChecked()
    await user.click(screen.getByRole('button', { name: '移到已結束' }))
    await waitForDialogToClose()
    expect(getColumn('已結束')).toContainElement(getCard())
  })

  it.each([
    ['cancel', true],
    ['keep', false]
  ])('should %s the upcoming events when chosen so', async (_, shouldCancel) => {
    renderApp([buildAcme('interviewing', 2, [buildInterview(1), buildAllDay('deadline', -1)])])
    await user.click(await screen.findByRole('button', { name: 'Acme 的操作' }))
    await user.click(await screen.findByRole('menuitem', { name: '已結束' }))
    await user.click(await screen.findByRole('radio', { name: '主動放棄' }))
    const checkbox = screen.getByRole('checkbox', { name: '同時取消 1 個未來行程' })
    expect(checkbox).toBeChecked()
    if (!shouldCancel) await user.click(checkbox)
    await user.click(screen.getByRole('button', { name: '移到已結束' }))
    await waitForDialogToClose()

    const events = await window.api.events.list()
    const cancelled = events.filter(({ cancelledAt }) => cancelledAt).map(({ id }) => id)
    expect(cancelled).toEqual(shouldCancel ? [11] : [])
    expect(screen.queryByText('已取消 1 個行程，復原時不會恢復') !== null).toBe(shouldCancel)
  })

  it('should keep the dialog and the choice when closing fails', async () => {
    renderApp([buildAcme('interviewing', 2, [buildInterview(-1, 'failed')])])
    await user.click(await screen.findByRole('button', { name: '結束應徵：Acme' }))
    window.api.applications.move = () => Promise.reject(new Error('Disk failure'))
    await user.click(await screen.findByRole('button', { name: '移到已結束' }))
    expect(await screen.findByText('Disk failure')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '未錄取' })).toBeChecked()
    expect(getColumn('面試階段')).toContainElement(getCard())
  })
})

describe('events outside their stage', () => {
  const closed = { outcome: 'ghosted' as const }

  it('should remind about each interview and assessment when moved back to saved', async () => {
    const assessment = { ...buildInterview(2), id: 12, type: 'assessment' as const, round: null }
    renderApp([buildAcme('interviewing', 2, [buildInterview(1), assessment])])
    await user.click(await screen.findByRole('button', { name: 'Acme 的操作' }))
    await user.click(await screen.findByRole('menuitem', { name: '收藏' }))
    await waitFor(() => expect(getCard()).toHaveTextContent('第 1 輪面試應在「面試階段」'))

    for (const next of ['測驗', null]) {
      await chooseNextStep('取消行程')
      const confirmation = await screen.findByRole('alertdialog')
      await user.click(within(confirmation).getByRole('button', { name: '取消行程' }))
      await waitFor(() => {
        if (next) expect(getCard()).toHaveTextContent(`${next}應在「面試階段」`)
        else expect(getCard()).not.toHaveTextContent('應在「面試階段」')
      })
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    }
    expect(getColumn('收藏')).toContainElement(getCard())
  })

  it('should keep reminding after the application is moved from closed to saved', async () => {
    renderApp([{ ...buildAcme('closed', 1, [buildInterview(1)]), ...closed }])
    await waitFor(() => expect(getCard()).toHaveTextContent('應在「面試階段」'))
    await user.click(screen.getByRole('button', { name: 'Acme 的操作' }))
    await user.click(await screen.findByRole('menuitem', { name: '收藏' }))
    await waitFor(() => expect(getColumn('收藏')).toContainElement(getCard()))
    expect(getCard()).toHaveTextContent('應在「面試階段」')
  })

  it('should remind without a status when an interview is added to a closed application', async () => {
    renderApp([{ ...buildAcme('closed', 1), ...closed }])
    await user.click(await screen.findByRole('button', { name: 'Acme 的操作' }))
    await user.click(await screen.findByRole('menuitem', { name: '新增行程' }))
    const form = await screen.findByRole('dialog', { name: '新增行程' })
    await user.click(within(form).getByRole('button', { name: '新增' }))
    await waitForDialogToClose()

    await waitFor(() => expect(getCard()).toHaveTextContent('第 1 輪·明天 10:00'))
    expect(getCard()).toHaveTextContent('第 1 輪面試應在「面試階段」')
    expect(getCard()).not.toHaveTextContent('已排程')
    expect(screen.getByRole('button', { name: '已排程 0' })).toBeInTheDocument()

    await chooseNextStep('移到「面試階段」')
    await waitFor(() => expect(getColumn('面試階段')).toContainElement(getCard()))
    await waitFor(() => expect(getCard()).not.toHaveTextContent('應在「面試階段」'))
    expect(getCard()).toHaveTextContent('已排程')
  })

  it('should move a closed application when the reminder is used in the detail', async () => {
    renderApp(
      [{ ...buildAcme('closed', 1, [buildInterview(1)]), ...closed }],
      '/board?application=1&event=11'
    )
    const status = await screen.findByRole('region', { name: '目前狀態' })
    expect(within(status).getByRole('button', { name: '取消行程' })).toBeInTheDocument()
    await user.click(within(status).getByRole('button', { name: '移到「面試階段」' }))
    await waitFor(() =>
      expect(screen.getByRole('region', { name: '目前狀態' })).toHaveTextContent('已排程')
    )
  })
})

describe('status filter', () => {
  const applications = [
    buildAcme('applied', 8),
    { ...buildAcme('applied', 1), id: 2, company: 'Globex' },
    { ...buildAcme('saved', 1), id: 3, company: 'Initech' }
  ]

  function getCompanies(): string[] {
    return screen.queryAllByRole('article').map((card) => card.querySelector('span')!.textContent)
  }

  it('should show only matching cards and remember the status in the address', async () => {
    renderApp(applications)
    await user.click(await screen.findByRole('button', { name: '該追蹤 1' }))
    expect(getCompanies()).toEqual(['Acme'])
    expect(router.state.location.search).toBe('?status=stale')

    await user.click(screen.getByRole('button', { name: 'Acme 的操作' }))
    expect(await screen.findByRole('menuitem', { name: '下移' })).toHaveAttribute(
      'aria-disabled',
      'true'
    )
    await user.keyboard('{Escape}')
    await user.click(await screen.findByRole('button', { name: '清除篩選' }))
    expect(getCompanies()).toHaveLength(3)
    expect(router.state.location.search).toBe('')
  })

  it('should combine the status with the keyword when both are used', async () => {
    renderApp(applications, '/board?status=waiting')
    await waitFor(() => expect(getCompanies()).toEqual(['Globex']))
    await user.type(screen.getByRole('searchbox'), 'acme')
    expect(getCompanies()).toEqual([])
    expect(screen.getByRole('button', { name: '該追蹤 1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '等待中 0' })).toBeInTheDocument()
  })

  it('should show every card when the status in the address is unknown', async () => {
    renderApp(applications, '/board?status=unknown')
    await screen.findByRole('button', { name: '該追蹤 1' })
    expect(getCompanies()).toHaveLength(3)
  })

  it('should move focus to the filter when the handled card no longer matches', async () => {
    renderApp([buildAcme('applied', 8)], '/board?status=stale')
    await chooseNextStep('移到「面試階段」')
    await waitFor(() => expect(getCompanies()).toEqual([]))
    await waitFor(() => expect(screen.getByRole('button', { name: '該追蹤 0' })).toHaveFocus())
  })
})

describe('guidance in the detail', () => {
  it('should record the result and suggest the next step when an interview has ended', async () => {
    renderApp([buildAcme('interviewing', 2, [buildInterview(-1)])], '/board?application=1')
    const status = await screen.findByRole('region', { name: '目前狀態' })
    await user.click(within(status).getByRole('button', { name: '記錄結果' }))
    await user.click(await screen.findByRole('radio', { name: '等待結果' }))
    await user.click(screen.getByRole('button', { name: '儲存' }))
    await waitFor(() =>
      expect(screen.getByRole('region', { name: '目前狀態' })).toHaveTextContent(
        '等待第 1 輪面試的結果'
      )
    )
  })

  it('should not repeat the actions when the same event is opened', async () => {
    renderApp([buildAcme('interviewing', 2, [buildInterview(-1)])], '/board?application=1&event=11')
    const status = await screen.findByRole('region', { name: '目前狀態' })
    expect(within(status).queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: '記錄結果' })).toHaveLength(1)
  })

  it('should keep focus in the panel when the used control is replaced', async () => {
    renderApp([buildAcme('offer', 1)])
    await user.click(await screen.findByRole('button', { name: /^Acme ?Engineer/ }))
    await user.click(await screen.findByRole('button', { name: '設定回覆期限' }))
    const form = await screen.findByRole('dialog', { name: '新增行程' })
    await user.click(within(form).getByRole('button', { name: '新增' }))

    await waitFor(() => {
      const status = screen.getByRole('region', { name: '目前狀態' })
      expect(status).toHaveTextContent('回覆期限：明天')
      expect(status.parentElement).toHaveFocus()
    })
  })

  it('should disappear and keep focus in the panel when the application is closed', async () => {
    renderApp(
      [buildAcme('interviewing', 2, [buildInterview(-1, 'failed')])],
      '/board?application=1'
    )
    await user.click(await screen.findByRole('button', { name: '結束應徵' }))
    await user.click(await screen.findByRole('button', { name: '移到已結束' }))
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: '目前狀態' })).not.toBeInTheDocument()
    )
    await waitFor(() =>
      expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement)
    )
  })
})

describe('guidance over time', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    vi.setSystemTime(atDay(0, 14))
  })

  it('should need action when an interview ends while the app is open', async () => {
    renderApp([buildAcme('interviewing', 2, [buildInterview(0)])])
    await screen.findByText('已排程', { selector: 'article *' })
    act(() => void vi.advanceTimersByTime(59 * 60_000))
    expect(getCard()).toHaveTextContent('已排程')
    act(() => void vi.advanceTimersByTime(60_000))
    expect(getCard()).toHaveTextContent('第 1 輪面試結束了，結果如何？')
  })
})

describe('guidance by keyboard', () => {
  it('should complete a whole step without a pointer', async () => {
    renderApp([buildAcme('interviewing', 2, [buildInterview(-1)])])
    ;(await screen.findByRole('button', { name: '下一步：Acme' })).focus()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(screen.getByRole('menuitem', { name: '記錄結果' })).toHaveFocus())
    await user.keyboard('{Enter}')
    const dialog = await screen.findByRole('dialog')
    within(dialog).getByRole('radio', { name: '未通過' }).focus()
    await user.keyboard(' ')
    within(dialog).getByRole('button', { name: '儲存' }).focus()
    await user.keyboard('{Enter}')
    await waitForDialogToClose()

    // The menu was replaced by a single button, so focus returns to the card.
    await waitFor(() => expect(getCard()).toContainElement(document.activeElement as HTMLElement))
    expect(getCard()).toHaveTextContent('第 1 輪面試未通過')
  })
})
