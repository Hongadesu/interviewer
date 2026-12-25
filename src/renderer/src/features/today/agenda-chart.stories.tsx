import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router'
import { EVENT_TYPES } from '@shared/events'
import type { Agenda } from '@shared/today'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'
import { between, buildEvent, CALENDAR_EVENTS } from '@/features/events/story-fixtures'
import { AgendaChart } from './agenda-chart'
import { AGENDA, buildAgenda, buildDay } from './story-fixtures'

const upcoming = [
  ...buildDay(0, ['interview']),
  ...buildDay(1, ['deadline', 'follow_up']),
  ...buildDay(4, ['interview', 'assessment'])
]
const YEAR_END = new Date(2026, 11, 29, 10)

const STATES: Record<string, Agenda> = {
  default: buildAgenda([...buildDay(-2, ['deadline', 'interview']), ...upcoming]),
  nothingPassed: buildAgenda(upcoming),
  manyPassed: buildAgenda([
    ...Array.from({ length: 10 }, (_, index) => buildDay(-index - 1, [...EVENT_TYPES])).flat(),
    ...upcoming
  ]),
  emptyWeek: buildAgenda([]),
  busyDay: buildAgenda([
    ...upcoming,
    ...buildDay(2, [...EVENT_TYPES, ...EVENT_TYPES, 'interview', 'interview'])
  ]),
  conflicts: AGENDA,
  acrossMonths: buildAgenda(
    [
      ...buildDay(-1, ['follow_up'], YEAR_END),
      ...buildDay(1, ['interview'], YEAR_END),
      ...buildDay(3, ['deadline', 'assessment'], YEAR_END)
    ],
    YEAR_END
  )
}

const meta = {
  title: 'Today/AgendaChart',
  component: AgendaChart,
  args: {
    agenda: STATES.default,
    passedLink: '/#passed',
    getDayLink: (date) => `/calendar?date=${date}&view=week`
  },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="w-120 bg-card p-4 text-sm text-card-foreground">
          <Story />
        </div>
      </MemoryRouter>
    )
  ]
} satisfies Meta<typeof AgendaChart>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const NothingPassed: Story = { args: { agenda: STATES.nothingPassed } }

export const ManyPassed: Story = { args: { agenda: STATES.manyPassed } }

export const EmptyWeek: Story = { args: { agenda: STATES.emptyWeek } }

export const BusyDay: Story = { args: { agenda: STATES.busyDay } }

export const Conflicts: Story = { args: { agenda: STATES.conflicts } }

export const AcrossMonths: Story = { args: { agenda: STATES.acrossMonths } }

/** The width of the chart when the window is zoomed in to 200%. */
export const Narrow: Story = {
  render: (args) => (
    <div className="w-58">
      <AgendaChart {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const links = within(canvasElement).getAllByRole('link')
    for (const link of links) await expect(link.scrollWidth).toBeLessThanOrEqual(link.clientWidth)
    await expect(links[1]).toHaveAccessibleName(/^今天 12\/24/)
  }
}

export const Dark: Story = {
  globals: { theme: 'dark' },
  render: (args) => (
    <div className="flex flex-col gap-8">
      {Object.entries(STATES).map(([name, agenda]) => (
        <AgendaChart key={name} {...args} agenda={agenda} />
      ))}
    </div>
  )
}

export const NavigateWithKeyboard: Story = {
  args: {
    agenda: buildAgenda([
      ...CALENDAR_EVENTS,
      buildEvent({ id: 20, schedule: between([12, 29, 10, 30], [12, 29, 11, 30]) })
    ])
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.tab()
    const passed = canvas.getByRole('link', { name: '逾期 2 個行程，面試 1、期限 1' })
    await expect(passed).toHaveFocus()
    await expect(passed).toHaveAttribute('href', '/#passed')
    const tooltip = await screen.findByText('2 個行程，面試 1、期限 1', {
      selector: '[data-slot=tooltip-content]'
    })
    await waitFor(() => expect(tooltip).toBeVisible())

    await userEvent.tab()
    const today = canvas.getByRole('link', {
      name: '今天 12/24 3 個行程，面試 1、測驗 1、追蹤 1，2 個時間衝突'
    })
    await expect(today).toHaveFocus()
    await expect(today).toHaveAttribute('href', '/calendar?date=2026-12-24&view=week')

    await userEvent.tab()
    await userEvent.tab()
    await expect(canvas.getByRole('link', { name: '週六 12/26 沒有行程' })).toHaveFocus()
    await userEvent.tab()
    await userEvent.tab()
    await userEvent.tab()
    await expect(
      canvas.getByRole('link', { name: '週二 12/29 2 個行程，面試 2，2 個時間衝突' })
    ).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole('link', { name: '週三 12/30 沒有行程' })).toHaveFocus()
  }
}
