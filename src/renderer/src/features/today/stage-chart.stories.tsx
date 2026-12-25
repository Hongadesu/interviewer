import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router'
import { expect, userEvent, within } from 'storybook/test'
import { StageChart, type StageChartProps } from './stage-chart'
import { STAGE_COUNTS } from './story-fixtures'

const EMPTY = { saved: 0, applied: 0, interviewing: 0, offer: 0, closed: 0 }

const STATES: Record<string, StageChartProps['counts']> = {
  default: STAGE_COUNTS,
  single: { ...EMPTY, applied: 1 },
  many: { saved: 24, applied: 121, interviewing: 47, offer: 8, closed: 316 },
  emptyStage: { ...STAGE_COUNTS, offer: 0 },
  allClosed: { ...EMPTY, closed: 12 }
}

const meta = {
  title: 'Today/StageChart',
  component: StageChart,
  args: { counts: STATES.default, getStageLink: (stage) => `/board?stage=${stage}` },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="w-72 bg-card p-4 text-sm text-card-foreground">
          <Story />
        </div>
      </MemoryRouter>
    )
  ]
} satisfies Meta<typeof StageChart>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const SingleApplication: Story = { args: { counts: STATES.single } }

export const TwoHundredApplications: Story = { args: { counts: STATES.many } }

export const EmptyStage: Story = { args: { counts: STATES.emptyStage } }

export const AllClosed: Story = { args: { counts: STATES.allClosed } }

export const Dark: Story = {
  globals: { theme: 'dark' },
  render: (args) => (
    <div className="flex flex-col gap-8">
      {Object.entries(STATES).map(([name, counts]) => (
        <StageChart key={name} {...args} counts={counts} />
      ))}
    </div>
  )
}

export const NavigateWithKeyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const names = ['收藏 3', '已投遞 8', '面試階段 4', 'Offer 1']
    const stages = ['saved', 'applied', 'interviewing', 'offer']
    for (const [index, name] of names.entries()) {
      await userEvent.tab()
      const link = canvas.getByRole('link', { name })
      await expect(link).toHaveFocus()
      await expect(link).toHaveAttribute('href', `/board?stage=${stages[index]}`)
    }
    await expect(canvas.getByText('另有 12 個應徵已結束')).toBeVisible()
  }
}
