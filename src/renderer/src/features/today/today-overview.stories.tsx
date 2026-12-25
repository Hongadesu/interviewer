import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router'
import { expect, within } from 'storybook/test'
import { AGENDA, STAGE_COUNTS, STATUS_COUNTS } from './story-fixtures'
import { TodayOverview } from './today-overview'

const meta = {
  title: 'Today/TodayOverview',
  component: TodayOverview,
  parameters: { layout: 'fullscreen' },
  args: {
    today: { stageCounts: STAGE_COUNTS, statusCounts: STATUS_COUNTS, agenda: AGENDA },
    getStageLink: (stage) => `/board?stage=${stage}`,
    passedLink: '/#passed',
    getDayLink: (date) => `/calendar?date=${date}&view=week`,
    getStatusLink: (status) => `/board?status=${status}`
  },
  decorators: [
    (Story, { parameters }) => (
      <MemoryRouter>
        <div className="bg-background p-6 text-foreground" style={{ width: parameters.width }}>
          <Story />
        </div>
      </MemoryRouter>
    )
  ]
} satisfies Meta<typeof TodayOverview>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  parameters: { width: 1280 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    for (const name of ['走到哪一步', '什麼時候', '球在誰手上'])
      await expect(canvas.getByRole('region', { name })).toBeVisible()
  }
}

export const MinimumWindow: Story = { parameters: { width: 1080 } }

export const Dark: Story = { parameters: { width: 1280 }, globals: { theme: 'dark' } }

export const Loading: Story = { args: { today: undefined }, parameters: { width: 1280 } }

export const LoadingDark: Story = { ...Loading, globals: { theme: 'dark' } }
