import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test'
import { ApplicationCard } from './application-card'
import { ApplicationCardMenu } from './application-card-menu'
import { allDay, between, buildEvent } from '@/features/events/story-fixtures'
import { buildApplication, STORY_NOW } from './story-fixtures'

const meta = {
  title: 'Applications/ApplicationCard',
  component: ApplicationCard,
  args: {
    application: buildApplication(),
    now: STORY_NOW,
    onOpen: fn(),
    menu: (
      <ApplicationCardMenu
        company="XX科技"
        stage="applied"
        onMoveToStage={fn()}
        onMoveUp={fn()}
        onMoveDown={fn()}
        onDelete={fn()}
        onAddEvent={fn()}
      />
    )
  },
  decorators: [
    (Story) => (
      <div className="w-60">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof ApplicationCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /XX科技 ?前端工程師/ }))
    await expect(args.onOpen).toHaveBeenCalledOnce()

    await userEvent.click(canvas.getByRole('button', { name: 'XX科技 的操作' }))
    await expect(args.onOpen).toHaveBeenCalledOnce()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
  }
}

export const EnteredToday: Story = {
  args: { application: buildApplication({ stageEnteredAt: STORY_NOW.toISOString() }) }
}

export const LongText: Story = {
  args: {
    application: buildApplication({
      company: '台灣國際數位金融科技整合服務股份有限公司台北分公司',
      title: 'Senior Staff Frontend Engineer, Developer Experience and Design Systems Platform'
    })
  }
}

export const NextInterview: Story = {
  args: {
    nextEvent: buildEvent({
      round: 2,
      title: '主管面',
      schedule: between([12, 25, 14], [12, 25, 15])
    })
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('明天 14:00')).toBeVisible()
  }
}

export const NextDeadlineWithLongName: Story = {
  args: {
    nextEvent: buildEvent({
      type: 'deadline',
      title: '繳交第二階段的系統設計作業與簡報',
      schedule: allDay('2026-12-30')
    })
  }
}

export const Closed: Story = {
  args: { application: buildApplication({ stage: 'closed', outcome: 'ghosted' }) }
}

export const Dragging: Story = { args: { isDragging: true } }

export const DropAbove: Story = { args: { dropEdge: 'top' } }

export const DropBelow: Story = { args: { dropEdge: 'bottom' } }
