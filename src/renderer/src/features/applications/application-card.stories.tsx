import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { ApplicationCard } from './application-card'
import { ApplicationCardMenu } from './application-card-menu'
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
        company="晨星科技"
        stage="applied"
        onMoveToStage={fn()}
        onMoveUp={fn()}
        onMoveDown={fn()}
        onDelete={fn()}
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
    await userEvent.click(canvas.getByRole('button', { name: /晨星科技 ?前端工程師/ }))
    await expect(args.onOpen).toHaveBeenCalledOnce()

    await userEvent.click(canvas.getByRole('button', { name: '晨星科技 的操作' }))
    await expect(args.onOpen).toHaveBeenCalledOnce()
    await userEvent.keyboard('{Escape}')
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

export const Closed: Story = {
  args: { application: buildApplication({ stage: 'closed', outcome: 'ghosted' }) }
}

export const Dragging: Story = { args: { isDragging: true } }

export const DropAbove: Story = { args: { dropEdge: 'top' } }

export const DropBelow: Story = { args: { dropEdge: 'bottom' } }
