import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { BoardEmptyState } from './board-empty-state'

const meta = {
  title: 'Applications/BoardEmptyState',
  component: BoardEmptyState,
  args: { onCreate: fn(), onShowGuides: fn() }
} satisfies Meta<typeof BoardEmptyState>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '新增應徵' }))
    await expect(args.onCreate).toHaveBeenCalledOnce()
    await userEvent.click(within(canvasElement).getByRole('button', { name: '看看怎麼使用' }))
    await expect(args.onShowGuides).toHaveBeenCalledOnce()
  }
}

export const Dark: Story = {
  globals: { theme: 'dark' },
  decorators: [
    (Story) => (
      <div className="bg-background">
        <Story />
      </div>
    )
  ]
}
