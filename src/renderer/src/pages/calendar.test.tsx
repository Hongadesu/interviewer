import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { EventDetail } from '@shared/events'
import { toLocalDate } from '@shared/local-date'
import { routes } from '@/app/router'
import { createStore } from '@/app/store'
import { formatPeriod, shiftPeriod } from '@/features/events/calendar-period'
import { formatSchedule } from '@/features/events/event-time'
import type { EventsCalendarProps } from '@/features/events/events-calendar'
import { allDay, between, buildEventDetail } from '@/features/events/story-fixtures'
import { createFakeApi } from '@/test/fake-api'

// The real calendar needs a layout engine; its stories cover rendering and dragging in a browser.
const calendar = vi.hoisted(() => ({ props: null as unknown as EventsCalendarProps }))
vi.mock('@/features/events/events-calendar', () => ({
  EventsCalendar: (props: EventsCalendarProps) => {
    calendar.props = props
    return (
      <ul aria-label="calendar">
        {props.events
          .filter(({ type }) => props.visibleTypes.includes(type))
          .map((event) => (
            <li key={event.id}>
              <button onClick={() => props.onOpen(event)}>{event.title}</button>
              {formatSchedule(event.schedule)}
            </li>
          ))}
      </ul>
    )
  }
}))

const user = userEvent.setup()
const TODAY = toLocalDate(new Date())

const INTERVIEW = buildEventDetail({
  id: 11,
  company: 'Acme',
  title: 'Manager',
  schedule: between([12, 24, 14], [12, 24, 15])
})
const DEADLINE = buildEventDetail({
  id: 12,
  type: 'deadline',
  company: 'Acme',
  title: 'Homework',
  schedule: allDay('2026-12-25')
})
const MOVED = between([12, 28, 14], [12, 28, 15])

function renderCalendar(path = '/calendar', events: EventDetail[] = [INTERVIEW, DEADLINE]): void {
  window.api = createFakeApi([
    { id: 1, company: 'Acme', title: 'Engineer', description: 'Build products', events }
  ])
  mount(path)
}

function mount(path = '/calendar'): () => void {
  return render(
    <Provider store={createStore()}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
    </Provider>
  ).unmount
}

function getPeriod(): string {
  return screen.getByRole('heading', { level: 1 }).textContent
}

async function findEvent(title: string): Promise<HTMLElement> {
  return (await screen.findByRole('button', { name: title })).closest('li')!
}

function getEvent(title: string): HTMLElement {
  return screen.getByRole('button', { name: title }).closest('li')!
}

async function reschedule(): Promise<void> {
  await findEvent('Manager')
  const event = calendar.props.events.find(({ id }) => id === INTERVIEW.id)!
  act(() => void calendar.props.onReschedule(event, MOVED))
}

async function createAt(slot: Parameters<EventsCalendarProps['onCreateAt']>[0]): Promise<void> {
  await findEvent('Manager')
  act(() => calendar.props.onCreateAt(slot))
  await screen.findByRole('dialog', { name: '新增行程' })
}

beforeEach(() => localStorage.clear())
afterEach(() => {
  act(() => void toast.dismiss())
})

describe('calendar period', () => {
  it('should be reachable from the navigation and show the current month', async () => {
    renderCalendar('/')
    await user.click(await screen.findByRole('link', { name: '行事曆' }))
    expect(getPeriod()).toBe(formatPeriod(TODAY, 'month'))
    expect(await findEvent('Manager')).toBeInTheDocument()
  })

  it('should show the date in the address', () => {
    renderCalendar('/calendar?date=2027-03-10')
    expect(getPeriod()).toBe('2027年3月')
    expect(calendar.props.date).toBe('2027-03-10')
  })

  it('should show today when the date in the address is invalid', () => {
    renderCalendar('/calendar?date=2027-02-30')
    expect(calendar.props.date).toBe(TODAY)
  })

  it('should change the period and return to today when the toolbar is used', async () => {
    renderCalendar()
    await user.click(screen.getByRole('button', { name: '下個月' }))
    expect(getPeriod()).toBe(formatPeriod(shiftPeriod(TODAY, 'month', 1), 'month'))
    await user.click(screen.getByRole('button', { name: '今天' }))
    expect(getPeriod()).toBe(formatPeriod(TODAY, 'month'))
  })

  it('should remember the view when the app is opened again', async () => {
    window.api = createFakeApi()
    const unmount = mount()
    expect(calendar.props.view).toBe('month')
    await user.click(screen.getByRole('button', { name: '週' }))
    expect(calendar.props.view).toBe('week')
    unmount()

    mount()
    expect(calendar.props.view).toBe('week')
  })

  it('should show the week of a busy day when its remaining events are requested', () => {
    renderCalendar()
    act(() => calendar.props.onShowWeek('2026-12-24'))
    expect(calendar.props).toMatchObject({ view: 'week', date: '2026-12-24' })
  })

  it('should show the view in the address without remembering it', () => {
    window.api = createFakeApi()
    const unmount = mount('/calendar?date=2026-12-24&view=week')
    expect(calendar.props).toMatchObject({ view: 'week', date: '2026-12-24' })
    unmount()

    mount()
    expect(calendar.props.view).toBe('month')
  })

  it('should show the remembered view when the view in the address is unknown', () => {
    localStorage.setItem('calendar-view', 'week')
    renderCalendar('/calendar?view=year')
    expect(calendar.props.view).toBe('week')
  })

  it('should keep the view in the address when only the date changes', async () => {
    renderCalendar('/calendar?date=2026-12-24&view=week')
    await user.click(screen.getByRole('button', { name: '下一週' }))
    expect(calendar.props).toMatchObject({ view: 'week', date: '2026-12-31' })
  })

  it('given a view in the address, when another one is chosen, then it is used and remembered', async () => {
    renderCalendar('/calendar?date=2026-12-24&view=week')
    await user.click(screen.getByRole('button', { name: '月' }))
    expect(calendar.props).toMatchObject({ view: 'month', date: '2026-12-24' })
    expect(localStorage.getItem('calendar-view')).toBe('month')
  })

  it('given the month view in the address, when a busy day is requested, then its week is shown', () => {
    renderCalendar('/calendar?view=month')
    act(() => calendar.props.onShowWeek('2026-12-24'))
    expect(calendar.props).toMatchObject({ view: 'week', date: '2026-12-24' })
  })
})

describe('calendar events', () => {
  it('should hide a type when it is filtered out', async () => {
    renderCalendar()
    await findEvent('Homework')
    await user.click(screen.getByRole('button', { name: '期限' }))
    expect(screen.queryByRole('button', { name: 'Homework' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Manager' })).toBeInTheDocument()
  })

  it('should show the event and the job description when an event is clicked once', async () => {
    renderCalendar('/calendar?date=2026-12-24')
    await user.click(await screen.findByRole('button', { name: 'Manager' }))
    expect(await screen.findByRole('region', { name: '面試：第 1 輪 · Manager' })).toBeVisible()
    expect(screen.getByText('Build products')).toBeVisible()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(calendar.props.date).toBe('2026-12-24')
  })

  it('should offer a retry when the events cannot be loaded', async () => {
    window.api = createFakeApi([{ id: 1, events: [INTERVIEW] }])
    const { list } = window.api.events
    window.api.events.list = () => Promise.reject(new Error('Disk failure'))
    mount()
    expect(await screen.findByText('Disk failure')).toBeInTheDocument()

    window.api.events.list = list
    await user.click(screen.getByRole('button', { name: '重試' }))
    expect(await findEvent('Manager')).toBeInTheDocument()
  })
})

describe('creating from the calendar', () => {
  it('should fill in the time when an empty time slot is clicked', async () => {
    localStorage.setItem('calendar-view', 'week')
    renderCalendar()
    await createAt({ startsAt: new Date(2026, 11, 29, 16, 30), isAllDay: false })
    expect(screen.getByLabelText('日期')).toHaveValue('2026-12-29')
    expect(screen.getByLabelText('開始')).toHaveValue('16:30')
    expect(screen.getByLabelText('結束')).toHaveValue('17:30')

    await user.click(screen.getByRole('radio', { name: '期限' }))
    expect(screen.getByLabelText('時間')).toHaveValue('16:30')
  })

  it('should suggest an all-day deadline when the all-day row is clicked', async () => {
    renderCalendar()
    await createAt({ startsAt: new Date(2026, 11, 29), isAllDay: true })
    expect(screen.getByRole('radio', { name: '期限' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: '全天' })).toBeChecked()
    expect(screen.getByLabelText('日期')).toHaveValue('2026-12-29')
  })

  it('given a hidden type, when an event of that type is created, then the type is shown again', async () => {
    renderCalendar()
    await findEvent('Homework')
    await user.click(screen.getByRole('button', { name: '期限' }))
    await createAt({ startsAt: new Date(2026, 11, 29), isAllDay: true })

    const form = screen.getByRole('dialog', { name: '新增行程' })
    await user.click(within(form).getByRole('combobox', { name: /^應徵/ }))
    await user.click(await screen.findByRole('option', { name: /^Acme/ }))
    await user.type(within(form).getByRole('textbox', { name: '名稱' }), 'Offer reply{Enter}')
    expect(await findEvent('Offer reply')).toHaveTextContent('2026年12月29日（週二）全天')
    expect(screen.getByRole('button', { name: 'Homework' })).toBeInTheDocument()
  })
})

describe('rescheduling', () => {
  it('should return to the original time when it is undone', async () => {
    renderCalendar()
    await reschedule()
    await waitFor(() => expect(getEvent('Manager')).toHaveTextContent('12月28日'))

    await user.click(await screen.findByRole('button', { name: '復原' }))
    await waitFor(() => expect(getEvent('Manager')).toHaveTextContent('12月24日'))
    expect((await window.api.events.list())[1].schedule).toEqual(INTERVIEW.schedule)
  })

  it('should return to the original time when saving fails', async () => {
    renderCalendar()
    window.api.events.update = () => Promise.reject(new Error('Disk failure'))
    await reschedule()
    expect(await screen.findByText('Disk failure')).toBeInTheDocument()
    await waitFor(() => expect(getEvent('Manager')).toHaveTextContent('12月24日'))
    expect(screen.queryByRole('button', { name: '復原' })).not.toBeInTheDocument()
  })

  it('should no longer offer to undo when the event is edited afterwards', async () => {
    renderCalendar()
    await reschedule()
    await screen.findByRole('button', { name: '復原' })
    await user.click(screen.getByRole('button', { name: 'Manager' }))
    await user.click(await screen.findByRole('button', { name: '編輯行程' }))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: '復原', hidden: true })).not.toBeInTheDocument()
    )
  })
})
