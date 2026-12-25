import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test'
import { ApplicationCardMenu } from './application-card-menu'

async function openMenu(canvasElement: HTMLElement): Promise<void> {
  within(canvasElement).getByRole('button', { name: 'XX科技 的操作' }).focus()
  await userEvent.keyboard('{Enter}')
  await screen.findByRole('menu')
}

const meta = {
  title: 'Applications/ApplicationCardMenu',
  component: ApplicationCardMenu,
  args: {
    company: 'XX科技',
    stage: 'applied',
    onMoveToStage: fn(),
    onMoveUp: fn(),
    onMoveDown: fn(),
    onDelete: fn(),
    onAddEvent: fn()
  },
  decorators: [
    (Story) => (
      <div className="flex h-72 w-60 items-start justify-end">
        <Story />
      </div>
    )
  ],
  play: ({ canvasElement }) => openMenu(canvasElement)
} satisfies Meta<typeof ApplicationCardMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Open: Story = {}

export const AtTop: Story = {
  args: { onMoveUp: undefined },
  play: async ({ canvasElement }) => {
    await openMenu(canvasElement)
    await expect(screen.getByRole('menuitem', { name: '上移' })).toHaveAttribute('aria-disabled')
  }
}

export const AtBottom: Story = { args: { onMoveDown: undefined } }

export const ReorderDisabledWhileFiltering: Story = {
  args: { onMoveUp: undefined, onMoveDown: undefined }
}

export const MoveWithKeyboard: Story = {
  play: async ({ args, canvasElement }) => {
    await openMenu(canvasElement)
    await expect(screen.queryByRole('menuitem', { name: '已投遞' })).not.toBeInTheDocument()

    const target = screen.getByRole('menuitem', { name: '面試階段' })
    for (let press = 0; press < 5 && document.activeElement !== target; press++) {
      await userEvent.keyboard('{ArrowDown}')
    }
    await expect(target).toHaveFocus()
    await userEvent.keyboard('{Enter}')

    await expect(args.onMoveToStage).toHaveBeenCalledExactlyOnceWith('interviewing')
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
  }
}

export const AddEvent: Story = {
  play: async ({ args, canvasElement }) => {
    await openMenu(canvasElement)
    await userEvent.click(screen.getByRole('menuitem', { name: '新增行程' }))
    await expect(args.onAddEvent).toHaveBeenCalledOnce()
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
  }
}
