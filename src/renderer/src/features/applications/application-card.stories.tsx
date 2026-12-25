import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test'
import { ApplicationCard } from './application-card'
import { ApplicationCardMenu } from './application-card-menu'
import { allDay, between, buildEvent } from '@/features/events/story-fixtures'
import { GUIDANCE_EXAMPLES } from '@/features/guidance/story-fixtures'
import { buildApplication, STORY_NOW } from './story-fixtures'

const meta = {
  title: 'Applications/ApplicationCard',
  component: ApplicationCard,
  args: {
    application: buildApplication(),
    now: STORY_NOW,
    onOpen: fn(),
    onGuidanceAction: fn(),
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

async function closeMenu(): Promise<void> {
  const menu = await screen.findByRole('menu')
  // Escape is ignored until the menu has received focus.
  await waitFor(() => expect(menu).toContainElement(document.activeElement as HTMLElement))
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(menu).not.toBeInTheDocument())
}

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /XX科技 ?前端工程師/ }))
    await expect(args.onOpen).toHaveBeenCalledOnce()

    await userEvent.click(canvas.getByRole('button', { name: 'XX科技 的操作' }))
    await expect(args.onOpen).toHaveBeenCalledOnce()
    await closeMenu()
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

export const SingleAction: Story = {
  args: GUIDANCE_EXAMPLES.interviewBeforeStage,
  play: async ({ args, canvasElement }) => {
    const button = within(canvasElement).getByRole('button', {
      name: '移到「面試階段」：XX科技'
    })
    await userEvent.click(button)
    await expect(args.onGuidanceAction).toHaveBeenCalledExactlyOnceWith({
      kind: 'move',
      stage: 'interviewing'
    })
    await expect(args.onOpen).not.toHaveBeenCalled()
  }
}

export const SeveralActions: Story = {
  args: GUIDANCE_EXAMPLES.noReply,
  play: async ({ args, canvasElement }) => {
    within(canvasElement).getByRole('button', { name: '下一步：XX科技' }).focus()
    await userEvent.keyboard('{Enter}')
    const items = await screen.findAllByRole('menuitem')
    await expect(items.map((item) => item.textContent)).toEqual([
      '移到「面試階段」',
      '移回「收藏」',
      '結束應徵',
      '再等一週'
    ])
    await waitFor(() => expect(items[0]).toHaveFocus())
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    await expect(args.onGuidanceAction).toHaveBeenCalledExactlyOnceWith({
      kind: 'close',
      suggestedOutcome: 'ghosted'
    })
    await expect(args.onOpen).not.toHaveBeenCalled()
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
  }
}

export const MisplacedEvent: Story = {
  args: GUIDANCE_EXAMPLES.assessmentWhileSaved,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('測驗「線上測驗」應在「面試階段」')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: '下一步：XX科技' }))
    const items = await screen.findAllByRole('menuitem')
    await expect(items.map((item) => item.textContent)).toEqual(['移到「面試階段」', '取消行程'])
    await closeMenu()
  }
}

export const MisplacedEventAfterClosing: Story = {
  args: GUIDANCE_EXAMPLES.interviewAfterClosing,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('無回音')).toBeVisible()
    await expect(canvas.getByText('第 1 輪面試應在「面試階段」')).toBeVisible()
    await expect(canvas.queryByText('已排程')).not.toBeInTheDocument()
  }
}

export const OfferDeadline: Story = {
  args: GUIDANCE_EXAMPLES.offerDeadline,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('待決定')).toBeVisible()
    // The deadline must not be repeated as the next event.
    await expect(canvas.getAllByText(/12\/31/)).toHaveLength(1)
  }
}

export const NothingToDo: Story = {
  args: GUIDANCE_EXAMPLES.awaitingReply,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('等待中')).toBeVisible()
    await expect(canvas.queryByRole('button', { name: /下一步/ })).not.toBeInTheDocument()
  }
}

export const GuidancePending: Story = {
  args: { ...GUIDANCE_EXAMPLES.interviewEnded, isGuidancePending: true }
}

const renderEverySituation: Story['render'] = (args) => (
  <div className="grid w-200 grid-cols-3 items-start gap-3 bg-background p-3">
    {Object.entries(GUIDANCE_EXAMPLES).map(([name, example]) => (
      <ApplicationCard key={name} {...args} {...example} />
    ))}
  </div>
)

export const EverySituation: Story = { render: renderEverySituation }

export const EverySituationDark: Story = {
  render: renderEverySituation,
  globals: { theme: 'dark' }
}

export const NarrowWithGuidance: Story = {
  args: GUIDANCE_EXAMPLES.resultOverdue,
  decorators: [
    (Story) => (
      <div className="w-36">
        <Story />
      </div>
    )
  ]
}
