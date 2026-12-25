import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { EventRemovalDialog } from './event-removal-dialog'

const meta = {
  title: 'Events/EventRemovalDialog',
  component: EventRemovalDialog,
  args: {
    open: true,
    removal: 'cancel',
    company: 'XX科技',
    eventTitle: '第 2 輪 · 主管面',
    onConfirm: fn(),
    onClose: fn()
  }
} satisfies Meta<typeof EventRemovalDialog>

export default meta
type Story = StoryObj<typeof meta>

export const CancelEvent: Story = {
  play: async ({ args }) => {
    await userEvent.click(await screen.findByRole('button', { name: '取消行程' }))
    await expect(args.onConfirm).toHaveBeenCalledOnce()
    await expect(args.onClose).not.toHaveBeenCalled()
  }
}

export const DeleteEvent: Story = {
  args: { removal: 'delete' },
  play: async ({ args }) => {
    await screen.findByRole('alertdialog')
    await userEvent.keyboard('{Escape}')
    await expect(args.onClose).toHaveBeenCalledOnce()
    await expect(args.onConfirm).not.toHaveBeenCalled()
  }
}

export const DeleteEventDark: Story = {
  args: { removal: 'delete' },
  globals: { theme: 'dark' }
}

export const Pending: Story = { args: { isPending: true } }

export const Failed: Story = { args: { removal: 'delete', error: '無法刪除，請再試一次' } }
