import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test'
import { EVENT_TYPES } from '@shared/events'
import { EventsCalendar } from './events-calendar'
import {
  allDay,
  at,
  between,
  buildEvent,
  CALENDAR_EVENTS,
  STORY_NOW,
  STORY_TODAY
} from './story-fixtures'

const meta = {
  title: 'Events/EventsCalendar',
  component: EventsCalendar,
  args: {
    view: 'month',
    date: STORY_TODAY,
    now: STORY_NOW,
    events: CALENDAR_EVENTS,
    visibleTypes: [...EVENT_TYPES],
    onOpen: fn(),
    onCreateAt: fn(),
    onReschedule: fn(),
    onShowWeek: fn()
  },
  decorators: [
    (Story) => (
      <div className="h-[680px] min-w-[960px]">
        <Story />
      </div>
    )
  ],
  render: function ControlledCalendar(args) {
    const [events, setEvents] = useState(args.events)
    const [view, setView] = useState(args.view)
    const [date, setDate] = useState(args.date)
    return (
      <EventsCalendar
        {...args}
        view={view}
        date={date}
        events={events}
        onShowWeek={(next) => {
          args.onShowWeek(next)
          setView('week')
          setDate(next)
        }}
        onReschedule={(event, schedule) => {
          args.onReschedule(event, schedule)
          setEvents((current) =>
            current.map((item) => (item.id === event.id ? { ...item, schedule } : item))
          )
        }}
      />
    )
  }
} satisfies Meta<typeof EventsCalendar>

export default meta
type Story = StoryObj<typeof meta>

const BUSY_DAY = Array.from({ length: 9 }, (_, index) =>
  buildEvent({
    id: index + 1,
    company: `公司 ${index + 1}`,
    schedule: between([12, 24, 9 + index], [12, 24, 10 + index])
  })
)

export const Month: Story = {}

export const MonthEmpty: Story = { args: { events: [] } }

export const MonthBusyDay: Story = {
  args: { events: BUSY_DAY },
  play: async ({ args, canvasElement }) => {
    const more = await within(canvasElement).findByRole('button', { name: /還有 \d+ 項/ })
    more.focus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onShowWeek).toHaveBeenCalledWith(STORY_TODAY)
    await expect(await within(canvasElement).findByText('全天')).toBeVisible()
  }
}

export const MonthAcrossYears: Story = {
  args: {
    date: '2027-01-01',
    events: [
      buildEvent({ id: 1, schedule: between([12, 31, 23], [13, 1, 1]) }),
      buildEvent({ id: 2, type: 'deadline', title: '回覆 Offer', schedule: allDay('2027-01-04') })
    ]
  }
}

export const MonthFiltered: Story = { args: { visibleTypes: ['interview'] } }

export const Week: Story = { args: { view: 'week' } }

export const WeekOverlapping: Story = {
  args: {
    view: 'week',
    events: [
      buildEvent({ id: 1, company: '甲公司', schedule: between([12, 24, 13], [12, 24, 15]) }),
      buildEvent({ id: 2, company: '乙公司', schedule: between([12, 24, 14], [12, 24, 15]) }),
      buildEvent({ id: 3, company: '丙公司', schedule: between([12, 24, 14, 30], [12, 24, 16]) }),
      buildEvent({ id: 4, company: '丁公司', schedule: between([12, 24, 16], [12, 24, 17]) })
    ]
  }
}

export const WeekAcrossMidnight: Story = {
  args: {
    view: 'week',
    events: [
      buildEvent({ id: 1, schedule: between([12, 24, 8], [12, 24, 8, 30]) }),
      buildEvent({ id: 2, company: '海外公司', schedule: between([12, 22, 22], [12, 23, 9]) }),
      buildEvent({ id: 3, type: 'deadline', title: '繳交作業', schedule: at([12, 25, 11]) })
    ]
  }
}

export const OpenWithKeyboard: Story = {
  play: async ({ args, canvasElement }) => {
    const event = await within(canvasElement).findByRole('button', { name: /^面試 14:00.*XX科技/ })
    event.focus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onOpen).toHaveBeenCalledWith(CALENDAR_EVENTS[4])
  }
}

export const CreateFromEmptyDay: Story = {
  play: async ({ args, canvasElement }) => {
    // Events stay hidden until the calendar has measured its rows, which clicks depend on.
    await within(canvasElement).findByRole('button', { name: /^面試 14:00.*XX科技/ })
    await clickAt(await getDay(canvasElement, '2026-12-16'))
    await waitFor(() =>
      expect(args.onCreateAt).toHaveBeenCalledWith({
        startsAt: new Date(2026, 11, 16, 10),
        isAllDay: false
      })
    )
  }
}

export const Reschedule: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const event = await canvas.findByRole('button', { name: /^面試 14:00.*XX科技/ })
    await drag(event, await getDay(canvasElement, '2026-12-30'))
    await waitFor(() =>
      expect(args.onReschedule).toHaveBeenCalledWith(
        CALENDAR_EVENTS[4],
        expect.objectContaining({
          startsAt: new Date(2026, 11, 30, 14).toISOString(),
          endsAt: new Date(2026, 11, 30, 15).toISOString()
        })
      )
    )
  }
}

export const RescheduleAllDay: Story = {
  play: async ({ args, canvasElement }) => {
    const event = await within(canvasElement).findByRole('button', { name: /回覆 Offer/ })
    await drag(event, await getDay(canvasElement, '2026-12-31'))
    await waitFor(() =>
      expect(args.onReschedule).toHaveBeenCalledWith(CALENDAR_EVENTS[7], allDay('2026-12-31'))
    )
  }
}

export const FinishedEventsStayInPlace: Story = {
  play: async ({ args, canvasElement }) => {
    const event = await within(canvasElement).findByRole('button', { name: /晨光電商/ })
    await drag(event, await getDay(canvasElement, '2026-12-30'))
    await expect(args.onReschedule).not.toHaveBeenCalled()
  }
}

export const DraggingOver: Story = {
  play: async ({ canvasElement }) => {
    const event = await within(canvasElement).findByRole('button', { name: /^面試 14:00.*XX科技/ })
    await dragOver(event, await getDay(canvasElement, '2026-12-30'))
  }
}

export const WeekDraggingOver: Story = {
  args: { view: 'week' },
  play: async ({ canvasElement }) => {
    const event = await within(canvasElement).findByRole('button', {
      name: /^面試 14:00.*XX科技/
    })
    const { right, top, height, width } = event.getBoundingClientRect()
    await dragOver(event, { clientX: right + width, clientY: top + height * 2 })
  }
}

interface Point {
  clientX: number
  clientY: number
}

async function getDay(canvasElement: HTMLElement, date: string): Promise<Point> {
  const day = await waitFor(() => {
    const element = canvasElement.querySelector(`[data-date="${date}"]`)
    if (!element) throw new Error(`${date} is not rendered`)
    return element
  })
  const { left, bottom, width } = day.getBoundingClientRect()
  return { clientX: left + width / 2, clientY: bottom - 8 }
}

async function clickAt(point: Point): Promise<void> {
  const target = document.elementFromPoint(point.clientX, point.clientY)!
  await fireEvent.mouseDown(target, point)
  await fireEvent.mouseUp(target, point)
  await fireEvent.click(target, point)
}

// The calendar listens to mouse events on the document rather than native drag events.
async function dragOver(element: HTMLElement, to: Point): Promise<void> {
  const { left, top } = element.getBoundingClientRect()
  const from = { clientX: left + 8, clientY: top + 8 }
  await fireEvent.mouseDown(element, from)
  for (let step = 1; step <= 4; step++) {
    await fireEvent.mouseMove(document, {
      clientX: from.clientX + ((to.clientX - from.clientX) * step) / 4,
      clientY: from.clientY + ((to.clientY - from.clientY) * step) / 4
    })
  }
}

async function drag(element: HTMLElement, to: Point): Promise<void> {
  await dragOver(element, to)
  await fireEvent.mouseUp(document, to)
}
