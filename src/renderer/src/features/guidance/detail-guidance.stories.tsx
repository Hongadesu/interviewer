import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { STORY_NOW } from '@/features/events/story-fixtures'
import { DetailGuidance } from './detail-guidance'
import { GUIDANCE_EXAMPLES } from './story-fixtures'

const meta = {
  title: 'Guidance/DetailGuidance',
  component: DetailGuidance,
  args: {
    guidance: GUIDANCE_EXAMPLES.interviewEnded.guidance,
    now: STORY_NOW,
    onAction: fn()
  },
  decorators: [
    (Story) => (
      <div className="w-100 bg-background p-3">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof DetailGuidance>

export default meta
type Story = StoryObj<typeof meta>

export const InterviewEnded: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('第 2 輪面試結束了，結果如何？')).toBeVisible()
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: '記錄結果' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onAction).toHaveBeenCalledExactlyOnceWith({
      kind: 'record_result',
      eventId: 1
    })
  }
}

export const NoReply: Story = {
  args: { guidance: GUIDANCE_EXAMPLES.noReply.guidance },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('9 天沒有動靜，可以寄信詢問')).toBeVisible()
    await expect(canvas.getAllByRole('button').map((button) => button.textContent)).toEqual([
      '移到「面試階段」',
      '移回「收藏」',
      '結束應徵',
      '再等一週'
    ])
    await userEvent.click(canvas.getByRole('button', { name: '再等一週' }))
    await expect(args.onAction).toHaveBeenCalledWith({
      kind: 'create_event',
      type: 'follow_up',
      daysFromNow: 7
    })
  }
}

export const MisplacedEvent: Story = {
  args: { guidance: GUIDANCE_EXAMPLES.assessmentWhileSaved.guidance },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: '取消行程' })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: '移到「面試階段」' }))
    await expect(args.onAction).toHaveBeenCalledExactlyOnceWith({
      kind: 'move',
      stage: 'interviewing'
    })
  }
}

export const MisplacedEventAfterClosing: Story = {
  args: { guidance: GUIDANCE_EXAMPLES.interviewAfterClosing.guidance }
}

export const NothingToDo: Story = {
  args: { guidance: GUIDANCE_EXAMPLES.awaitingReply.guidance },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button')).not.toBeInTheDocument()
  }
}

export const Pending: Story = { args: { isPending: true } }

export const EverySituation: Story = {
  render: (args) => (
    <div className="flex flex-col gap-3">
      {Object.entries(GUIDANCE_EXAMPLES).map(([name, { guidance }]) => (
        <div key={name}>
          <DetailGuidance {...args} guidance={guidance} />
        </div>
      ))}
    </div>
  ),
  // Repeats the same landmark on purpose to compare the texts.
  parameters: { a11y: { config: { rules: [{ id: 'landmark-unique', enabled: false }] } } }
}

export const Dark: Story = {
  args: { guidance: GUIDANCE_EXAMPLES.resultOverdue.guidance },
  globals: { theme: 'dark' }
}
