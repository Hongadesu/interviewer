import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import { PreviousInterviews } from './previous-interviews'
import { APPLICATION_EVENTS, between, buildEventDetail } from './story-fixtures'

const meta = {
  title: 'Events/PreviousInterviews',
  component: PreviousInterviews,
  args: { current: APPLICATION_EVENTS[2], events: APPLICATION_EVENTS },
  decorators: [
    (Story) => (
      <div className="w-[28rem]">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof PreviousInterviews>

export default meta
type Story = StoryObj<typeof meta>

export const OneRound: Story = {}

export const SeveralRounds: Story = {
  args: {
    current: buildEventDetail({
      id: 20,
      round: 3,
      schedule: between([12, 30, 14], [12, 30, 15])
    }),
    events: APPLICATION_EVENTS.map((event) =>
      event.id === 13 ? { ...event, result: 'passed' as const } : event
    )
  },
  play: async ({ canvasElement }) => {
    const rounds = within(canvasElement).getAllByRole('listitem')
    await expect(rounds[0]).toHaveTextContent('第 2 輪')
    await expect(rounds[1]).toHaveTextContent('第 1 輪')
  }
}

export const WithoutNotes: Story = {
  args: {
    events: [buildEventDetail({ schedule: between([12, 15, 10], [12, 15, 11]) })]
  }
}
