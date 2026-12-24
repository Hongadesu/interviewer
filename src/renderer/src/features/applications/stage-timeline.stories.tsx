import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import { StageTimeline } from './stage-timeline'
import { buildApplicationDetail, COMPLETE_APPLICATION } from './story-fixtures'

const meta = {
  title: 'Applications/StageTimeline',
  component: StageTimeline,
  args: { stageChanges: COMPLETE_APPLICATION.stageChanges }
} satisfies Meta<typeof StageTimeline>

export default meta
type Story = StoryObj<typeof meta>

export const MultipleChanges: Story = {
  play: async ({ canvasElement }) => {
    const items = within(canvasElement).getAllByRole('listitem')
    await expect(items[0]).toHaveTextContent('從「已投遞」移到「面試中」')
    await expect(items[2]).toHaveTextContent('加入「收藏」')
  }
}

export const CreatedOnly: Story = {
  args: { stageChanges: buildApplicationDetail().stageChanges }
}

export const Reopened: Story = {
  args: {
    stageChanges: [
      ...COMPLETE_APPLICATION.stageChanges,
      {
        id: 4,
        fromStage: 'interviewing',
        toStage: 'closed',
        outcome: 'ghosted',
        changedAt: new Date(2026, 11, 22, 10).toISOString()
      },
      {
        id: 5,
        fromStage: 'closed',
        toStage: 'interviewing',
        outcome: null,
        changedAt: new Date(2026, 11, 24, 10).toISOString()
      }
    ]
  }
}
