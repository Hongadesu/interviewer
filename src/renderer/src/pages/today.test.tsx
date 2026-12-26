import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApplicationDetail, Stage } from '@shared/applications'
import type { EventDetail, EventType } from '@shared/events'
import { toLocalDate } from '@shared/local-date'
import { routes } from '@/app/router'
import { createStore } from '@/app/store'
import { buildEventDetail } from '@/features/events/story-fixtures'
import { createFakeApi } from '@/test/fake-api'

// The real calendar needs a layout engine; the listed events are enough to compare the numbers.
vi.mock('@/features/events/events-calendar', () => ({ EventsCalendar: () => null }))

const user = userEvent.setup()
let router: ReturnType<typeof createMemoryRouter>

function atDay(offset: number, hour = 12): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hour)
}

function buildApp(
  id: number,
  company: string,
  stage: Stage,
  events: EventDetail[] = [],
  quietDays = 0
): Partial<ApplicationDetail> {
  return {
    id,
    company,
    title: 'Engineer',
    stage,
    outcome: stage === 'closed' ? 'withdrawn' : null,
    stageEnteredAt: atDay(-quietDays, 0).toISOString(),
    lastActivityAt: atDay(-quietDays, 0).toISOString(),
    events: events.map((event) => ({ ...event, applicationId: id, company }))
  }
}

function buildTimed(id: number, days: number, hour = 14, round = 1): EventDetail {
  return buildEventDetail({
    id,
    round,
    schedule: {
      isAllDay: false,
      startsAt: atDay(days, hour).toISOString(),
      endsAt: atDay(days, hour + 1).toISOString(),
      timeZone: 'Asia/Taipei'
    }
  })
}

function buildAllDay(id: number, days: number, type: EventType = 'deadline'): EventDetail {
  return buildEventDetail({
    id,
    type,
    schedule: {
      isAllDay: true,
      startsAt: toLocalDate(atDay(days)),
      endsAt: null,
      timeZone: null
    }
  })
}

function renderApp(applications: Partial<ApplicationDetail>[], prepareApi?: () => void): void {
  window.api = createFakeApi(applications)
  prepareApi?.()
  router = createMemoryRouter(routes)
  render(
    <Provider store={createStore()}>
      <RouterProvider router={router} />
    </Provider>
  )
}

function getSection(name: string): HTMLElement {
  return screen.getByRole('region', { name, hidden: true })
}

async function findSection(name: string): Promise<HTMLElement> {
  await screen.findByRole('region', { name: '需要處理' })
  return getSection(name)
}

function getRows(section: string): string[] {
  return within(getSection(section))
    .queryAllByRole('listitem', { hidden: true })
    .map((row) => row.querySelector('button')!.textContent)
}

/** Reads the number of a chart entry, for example the one of `收藏`. */
function getCount(chart: string, name: string): number {
  const links = within(getSection(chart)).getAllByRole('link', { hidden: true })
  const link = links.find(({ textContent }) => textContent.includes(name))!
  return Number(/\d+/.exec(link.textContent.replace(name, ''))![0])
}

async function chooseOther(company: string, item: string): Promise<void> {
  await user.click(await screen.findByRole('button', { name: `其他操作：${company}` }))
  await user.click(await screen.findByRole('menuitem', { name: item }))
}

async function waitForDialogToClose(): Promise<void> {
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
}

async function recordResult(result: string): Promise<void> {
  const dialog = await screen.findByRole('dialog')
  await user.click(within(dialog).getByRole('radio', { name: result }))
  await user.click(within(dialog).getByRole('button', { name: '儲存' }))
  await waitForDialogToClose()
}

beforeEach(() => localStorage.clear())
afterEach(() => {
  act(() => void toast.dismiss())
  vi.useRealTimers()
})

describe('today overview', () => {
  const APPLICATIONS = [
    buildApp(1, 'Acme', 'interviewing', [buildTimed(11, -2), buildTimed(12, 1, 14, 2)]),
    buildApp(2, 'Globex', 'applied', [buildAllDay(21, -1), buildAllDay(22, 1, 'follow_up')]),
    buildApp(3, 'Initech', 'applied', [], 9),
    buildApp(4, 'Umbrella', 'saved'),
    buildApp(5, 'Hooli', 'closed', [buildTimed(51, -3), buildTimed(52, 3)])
  ]

  it('should be the first page when the app is opened', async () => {
    renderApp(APPLICATIONS)
    expect(await screen.findByRole('link', { name: '今天' })).toHaveAttribute(
      'aria-current',
      'page'
    )
    expect(await findSection('走到哪一步')).toBeInTheDocument()
    expect(getRows('需要處理')).toHaveLength(2)
    expect(screen.getByText('另有 1 個應徵已結束')).toBeInTheDocument()
  })

  it.each([
    ['收藏', 1],
    ['已投遞', 2],
    ['面試階段', 1],
    ['Offer', 0]
  ])('should show as many cards as counted when the stage %s is clicked', async (label, count) => {
    renderApp(APPLICATIONS)
    const chart = await findSection('走到哪一步')
    expect(getCount('走到哪一步', label)).toBe(count)
    await user.click(within(chart).getByRole('link', { name: new RegExp(`^${label}`) }))
    const column = await screen.findByRole('region', { name: label })
    expect(within(column).queryAllByRole('article')).toHaveLength(count)
    expect(within(column).getByRole('heading', { name: label })).toHaveFocus()
  })

  it.each([
    ['需要處理', 2],
    ['待決定', 1],
    ['已排程', 0],
    ['該追蹤', 1],
    ['等待中', 0]
  ])('should show as many cards as counted when the status %s is clicked', async (label, count) => {
    renderApp(APPLICATIONS)
    const chart = await findSection('球在誰手上')
    expect(getCount('球在誰手上', label)).toBe(count)
    await user.click(within(chart).getByRole('link', { name: new RegExp(`^${label}`) }))
    await screen.findByRole('button', { name: `${label} ${count}`, pressed: true })
    expect(screen.queryAllByRole('article')).toHaveLength(count)
  })

  it('should list as many events as counted, including those of closed applications', async () => {
    renderApp(APPLICATIONS)
    const chart = await findSection('什麼時候')
    const summaries = within(chart)
      .getAllByRole('link')
      .map((link) => parseInt([...link.querySelectorAll('.sr-only')].at(-1)!.textContent, 10) || 0)
    expect(summaries).toEqual([3, 0, 2, 0, 1, 0, 0, 0])

    const groups = within(getSection('行程')).getAllByRole('group')
    expect(groups.map((group) => within(group).getAllByRole('listitem').length)).toEqual([3, 2, 1])
  })

  it('should open the week of the day when a day is clicked', async () => {
    renderApp(APPLICATIONS)
    const chart = await findSection('什麼時候')
    await user.click(within(chart).getAllByRole('link')[2])
    expect(router.state.location.pathname).toBe('/calendar')
    expect(router.state.location.search).toBe(`?date=${toLocalDate(atDay(1))}&view=week`)
    expect(screen.getByRole('button', { name: '週' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('should move focus to the passed events each time their column is clicked', async () => {
    renderApp(APPLICATIONS)
    const link = within(await findSection('什麼時候')).getByRole('link', { name: /^逾期/ })
    for (let click = 0; click < 2; click++) {
      await user.click(link)
      await waitFor(() => expect(screen.getByRole('heading', { name: '逾期' })).toHaveFocus())
      expect(router.state.location.hash).toBe('')
    }
  })

  it('should move focus to the list when no event has passed', async () => {
    renderApp([buildApp(1, 'Acme', 'applied')])
    await user.click(within(await findSection('什麼時候')).getByRole('link', { name: /^逾期/ }))
    await waitFor(() => expect(screen.getByRole('heading', { name: '行程' })).toHaveFocus())
  })
})

describe('today lists', () => {
  it('should update the chart and the list when a result is recorded', async () => {
    renderApp([buildApp(1, 'Acme', 'interviewing', [buildTimed(11, -1)])])
    await user.click(await screen.findByRole('button', { name: '記錄結果：Acme' }))
    await recordResult('通過')
    await waitFor(() => expect(getRows('需要處理')).toEqual([]))
    expect(getCount('球在誰手上', '需要處理')).toBe(0)
    expect(getCount('球在誰手上', '等待中')).toBe(1)
    expect(screen.getByText('沒有逾期的行程，接下來 7 天也沒有安排')).toBeInTheDocument()
  })

  it('should move focus to the next row, and to the heading after the last one', async () => {
    renderApp([
      buildApp(1, 'Acme', 'applied', [buildAllDay(11, -3)]),
      buildApp(2, 'Globex', 'applied', [buildAllDay(21, -2)])
    ])
    await user.click(await screen.findByRole('button', { name: '標記完成：Acme' }))
    await waitFor(() => expect(getRows('需要處理')).toHaveLength(1))
    const list = getSection('需要處理')
    await waitFor(() => expect(within(list).getByRole('button', { name: /^Globex/ })).toHaveFocus())

    await user.click(screen.getByRole('button', { name: '標記完成：Globex' }))
    expect(await screen.findByText('目前都處理完了')).toBeInTheDocument()
    await waitFor(() => expect(within(list).getByRole('heading')).toHaveFocus())
  })

  it('should move the event to its new day when it is rescheduled', async () => {
    renderApp([buildApp(1, 'Acme', 'applied', [buildAllDay(11, -1)])])
    await chooseOther('Acme', '改期')
    const dialog = await screen.findByRole('dialog')
    const date = within(dialog).getByLabelText(/^日期/)
    await user.clear(date)
    await user.type(date, toLocalDate(atDay(2)))
    await user.click(within(dialog).getByRole('button', { name: '儲存' }))
    await waitForDialogToClose()

    await waitFor(() => expect(getRows('需要處理')).toEqual([]))
    expect(screen.queryByRole('group', { name: '逾期' })).not.toBeInTheDocument()
    expect(getRows('行程')).toHaveLength(1)
    expect(getCount('球在誰手上', '已排程')).toBe(1)
  })

  it('should leave the stale list when waiting another week', async () => {
    renderApp([buildApp(1, 'Acme', 'applied', [], 9)])
    await user.click(await screen.findByRole('button', { name: '下一步：Acme' }))
    await user.click(await screen.findByRole('menuitem', { name: '再等一週' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: '新增' }))
    await waitForDialogToClose()
    await waitFor(() => expect(getRows('該追蹤')).toEqual([]))
    expect(getCount('球在誰手上', '已排程')).toBe(1)
  })

  it('should show the next event when one of several is handled', async () => {
    renderApp([
      buildApp(1, 'Acme', 'applied', [buildAllDay(11, -3), buildAllDay(12, -2, 'follow_up')])
    ])
    expect(await screen.findByText('另有 1 個行程待處理')).toBeInTheDocument()
    expect(screen.getByText('期限已過，處理好了嗎？')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '標記完成：Acme' }))
    expect(await screen.findByText('追蹤時間已過，有新進展嗎？')).toBeInTheDocument()
    expect(screen.queryByText(/另有 1 個行程/)).not.toBeInTheDocument()
    expect(getRows('需要處理')).toHaveLength(1)
  })

  it('should expand the event in the panel and restore focus when it is handled there', async () => {
    renderApp([
      buildApp(1, 'Acme', 'applied', [buildAllDay(11, -3)]),
      buildApp(2, 'Globex', 'applied', [buildAllDay(21, -2)])
    ])
    const list = await findSection('行程')
    await user.click(within(list).getByRole('button', { name: /Acme/ }))
    const panel = await screen.findByRole('dialog')
    const event = await within(panel).findByRole('region', { name: '期限：期限' })
    await user.click(within(event).getByRole('button', { name: '標記完成' }))
    await waitFor(() => expect(getRows('行程')).toHaveLength(1))

    await user.keyboard('{Escape}')
    await waitForDialogToClose()
    await waitFor(() => expect(within(list).getByRole('button', { name: /Globex/ })).toHaveFocus())
  })

  it('should handle one row after another without a pointer', async () => {
    renderApp([
      buildApp(1, 'Acme', 'interviewing', [buildTimed(11, -2)]),
      buildApp(2, 'Globex', 'applied', [buildAllDay(21, -1)])
    ])
    ;(await screen.findByRole('button', { name: '記錄結果：Acme' })).focus()
    await user.keyboard('{Enter}')
    const dialog = await screen.findByRole('dialog')
    within(dialog).getByRole('radio', { name: '通過' }).focus()
    await user.keyboard(' ')
    within(dialog).getByRole('button', { name: '儲存' }).focus()
    await user.keyboard('{Enter}')
    await waitForDialogToClose()

    const list = getSection('需要處理')
    await waitFor(() => expect(within(list).getByRole('button', { name: /^Globex/ })).toHaveFocus())
    await user.tab()
    expect(screen.getByRole('button', { name: '標記完成：Globex' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(await screen.findByText('目前都處理完了')).toBeInTheDocument()
  })
})

describe('today over time', () => {
  function startAt(date: Date): void {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    vi.setSystemTime(date)
  }

  it('should ask for the result when an interview ends while the app is open', async () => {
    startAt(atDay(0, 14))
    renderApp([buildApp(1, 'Acme', 'interviewing', [buildTimed(11, 0)])])
    await findSection('需要處理')
    expect(getRows('需要處理')).toEqual([])
    expect(screen.queryByText('進行中')).not.toBeInTheDocument()

    act(() => void vi.advanceTimersByTime(60 * 60_000))
    expect(screen.getByText('第 1 輪面試結束了，結果如何？')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: '逾期' })).toBeInTheDocument()
  })

  it('should start from the new day when midnight passes', async () => {
    startAt(atDay(0, 23))
    renderApp([buildApp(1, 'Acme', 'applied', [buildAllDay(11, 0), buildAllDay(12, 1)])])
    await findSection('需要處理')
    expect(getRows('需要處理')).toEqual([])

    act(() => void vi.advanceTimersByTime(60 * 60_000))
    expect(getRows('需要處理')).toHaveLength(1)
    const today = screen.getByRole('group', { name: /^今天/ })
    expect(within(today).getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getByRole('group', { name: '逾期' })).toBeInTheDocument()
  })
})

describe('today without data', () => {
  it('should offer to create an application when there is none', async () => {
    renderApp([])
    expect(await screen.findByText('求職，從記錄開始')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: '走到哪一步' })).not.toBeInTheDocument()
  })

  it('should show empty charts when every application is closed', async () => {
    renderApp([buildApp(1, 'Acme', 'closed')])
    await findSection('需要處理')
    expect(screen.getByText('沒有進行中的應徵')).toBeInTheDocument()
    expect(screen.getByText('另有 1 個應徵已結束')).toBeInTheDocument()
    expect(screen.getByText('目前都處理完了')).toBeInTheDocument()
  })

  it.each([
    ['applications', '無法載入應徵'],
    ['events', '無法載入行程']
  ] as const)('should offer a retry when the %s cannot be loaded', async (source, title) => {
    renderApp([buildApp(1, 'Acme', 'applied')], () => {
      vi.spyOn(window.api[source], 'list').mockRejectedValueOnce(new Error('Disk failure'))
    })
    expect(await screen.findByText(title)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: '走到哪一步' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '重試' }))
    expect(await findSection('走到哪一步')).toBeInTheDocument()
  })
})
