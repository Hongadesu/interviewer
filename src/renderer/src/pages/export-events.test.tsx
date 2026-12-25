import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { toast } from 'sonner'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EventDetail, EventSchedule } from '@shared/events'
import { routes } from '@/app/router'
import { createStore } from '@/app/store'
import { buildEventDetail } from '@/features/events/story-fixtures'
import { createFakeApi } from '@/test/fake-api'

// The real calendar needs a layout engine.
vi.mock('@/features/events/events-calendar', () => ({ EventsCalendar: () => null }))

const user = userEvent.setup()

function atDay(offset: number, endHour: number | null = 15): EventSchedule {
  const now = new Date()
  const toIso = (hour: number): string =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hour).toISOString()
  return {
    isAllDay: false,
    startsAt: toIso(14),
    endsAt: endHour === null ? null : toIso(endHour),
    timeZone: 'Asia/Taipei'
  }
}

const TIMESTAMP = new Date().toISOString()
const INTERVIEW = buildEventDetail({ id: 1, schedule: atDay(40) })
const FOLLOW_UP = buildEventDetail({ id: 2, type: 'follow_up', schedule: atDay(1, null) })
const EVENTS = [
  INTERVIEW,
  FOLLOW_UP,
  buildEventDetail({ id: 3, schedule: atDay(-1) }),
  buildEventDetail({ id: 4, type: 'deadline', schedule: atDay(-1, null) }),
  buildEventDetail({ id: 5, schedule: atDay(-1), result: 'passed', completedAt: TIMESTAMP }),
  buildEventDetail({ id: 6, schedule: atDay(2), cancelledAt: TIMESTAMP })
]

function renderApp(path: string, events: EventDetail[] = EVENTS): void {
  window.api = createFakeApi([{ id: 1, company: 'Acme', stage: 'interviewing', events }])
  vi.spyOn(window.api.events, 'export')
  render(
    <Provider store={createStore()}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
    </Provider>
  )
}

afterEach(() => {
  act(() => void toast.dismiss())
})

describe('exporting from the calendar page', () => {
  it('given events in every state, when they are exported, then only the upcoming ones are included regardless of the shown month', async () => {
    renderApp('/calendar')
    await user.click(await screen.findByRole('button', { name: /^匯出（2 個/ }))

    expect(window.api.events.export).toHaveBeenCalledWith([1, 2])
    expect(await screen.findByText('已匯出 2 個行程')).toBeInTheDocument()
    expect(screen.getByText(/^包含面試、追蹤。/)).toBeInTheDocument()
  })

  it('given a hidden event type, when events are exported, then that type is left out', async () => {
    renderApp('/calendar')
    await screen.findByRole('button', { name: /^匯出（2 個/ })
    await user.click(screen.getByRole('button', { name: '追蹤' }))
    await user.click(screen.getByRole('button', { name: /^匯出（1 個/ }))

    expect(window.api.events.export).toHaveBeenCalledWith([1])
    expect(await screen.findByText(/^包含面試。/)).toBeInTheDocument()
  })

  it('should not export when no visible event is upcoming', async () => {
    renderApp('/calendar', [EVENTS[2]])
    await user.click(await screen.findByRole('button', { name: /沒有即將到來的行程/ }))
    expect(window.api.events.export).not.toHaveBeenCalled()
  })

  it('should show the reason when the export fails', async () => {
    renderApp('/calendar')
    vi.mocked(window.api.events.export).mockRejectedValue(new Error('無法寫入檔案'))
    await user.click(await screen.findByRole('button', { name: /^匯出（2 個/ }))

    expect(await screen.findByText('無法寫入檔案')).toBeInTheDocument()
    expect(screen.queryByText(/^已匯出/)).not.toBeInTheDocument()
  })

  it('should show no message when the user cancels', async () => {
    renderApp('/calendar')
    vi.mocked(window.api.events.export).mockResolvedValue(null)
    const button = await screen.findByRole('button', { name: /^匯出（2 個/ })
    await user.click(button)

    await waitFor(() => expect(button).not.toHaveAttribute('aria-disabled', 'true'))
    expect(document.querySelector('[data-sonner-toast]')).not.toBeInTheDocument()
  })
})

describe('exporting from the detail', () => {
  it('given an upcoming interview, when it is exported from its menu, then only that event is included', async () => {
    renderApp('/calendar?application=1&event=1')
    await user.click(await screen.findByRole('button', { name: '行程的更多操作' }))
    await user.click(await screen.findByRole('menuitem', { name: '匯出到行事曆' }))

    expect(window.api.events.export).toHaveBeenCalledWith([1])
    expect(await screen.findByText('已匯出 1 個行程')).toBeInTheDocument()
  })
})
