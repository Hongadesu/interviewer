import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router'
import { ACTION_STATUSES } from '@shared/guidance'
import { expect, userEvent, within } from 'storybook/test'
import { StatusChart, type StatusChartProps } from './status-chart'
import { STATUS_COUNTS } from './story-fixtures'

const EMPTY = { needs_action: 0, deciding: 0, scheduled: 0, stale: 0, waiting: 0 }

const STATES: Record<string, StatusChartProps['counts']> = {
  default: STATUS_COUNTS,
  single: { ...EMPTY, waiting: 5 },
  uneven: { needs_action: 1, deciding: 1, scheduled: 2, stale: 6, waiting: 190 },
  empty: EMPTY
}

const meta = {
  title: 'Today/StatusChart',
  component: StatusChart,
  args: { counts: STATES.default, getStatusLink: (status) => `/board?status=${status}` },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="w-72 bg-card p-4 text-sm text-card-foreground">
          <Story />
        </div>
      </MemoryRouter>
    )
  ]
} satisfies Meta<typeof StatusChart>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const SingleStatus: Story = { args: { counts: STATES.single } }

export const Uneven: Story = { args: { counts: STATES.uneven } }

export const NoActiveApplications: Story = { args: { counts: STATES.empty } }

export const Dark: Story = {
  globals: { theme: 'dark' },
  render: (args) => (
    <div className="flex flex-col gap-8">
      {Object.entries(STATES).map(([name, counts]) => (
        <StatusChart key={name} {...args} counts={counts} />
      ))}
    </div>
  )
}

export const NavigateWithKeyboard: Story = {
  args: { counts: STATES.uneven },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const names = ['需要處理 1', '待決定 1', '已排程 2', '該追蹤 6', '等待中 190']
    for (const [index, name] of names.entries()) {
      await userEvent.tab()
      const link = canvas.getByRole('link', { name })
      await expect(link).toHaveFocus()
      await expect(link).toHaveAttribute('href', `/board?status=${ACTION_STATUSES[index]}`)
    }
  }
}
