import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { DeleteApplicationDialog } from './delete-application-dialog'

const meta = {
  title: 'Applications/DeleteApplicationDialog',
  component: DeleteApplicationDialog,
  args: {
    open: true,
    company: 'XX科技',
    title: '前端工程師',
    onConfirm: fn(),
    onCancel: fn()
  }
} satisfies Meta<typeof DeleteApplicationDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithEvents: Story = {
  args: { eventCount: 3 },
  play: async () => {
    await expect(await screen.findByRole('alertdialog')).toHaveTextContent('以及 3 個行程')
  }
}

export const Confirm: Story = {
  play: async ({ args }) => {
    await userEvent.click(await screen.findByRole('button', { name: '刪除' }))
    await expect(args.onConfirm).toHaveBeenCalledOnce()
    await expect(args.onCancel).not.toHaveBeenCalled()
  }
}

export const CancelWithKeyboard: Story = {
  play: async ({ args }) => {
    await screen.findByRole('alertdialog')
    await userEvent.keyboard('{Escape}')
    await expect(args.onCancel).toHaveBeenCalledOnce()
    await expect(args.onConfirm).not.toHaveBeenCalled()
  }
}

export const Deleting: Story = { args: { isDeleting: true } }

export const DeleteFailed: Story = { args: { deleteError: '無法刪除，請再試一次' } }
