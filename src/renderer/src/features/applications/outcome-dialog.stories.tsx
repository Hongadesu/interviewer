import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { OutcomeDialog } from './outcome-dialog'

const meta = {
  title: 'Applications/OutcomeDialog',
  component: OutcomeDialog,
  args: { open: true, company: 'XX科技', onConfirm: fn(), onCancel: fn() }
} satisfies Meta<typeof OutcomeDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Unselected: Story = {
  play: async () => {
    await expect(await screen.findByRole('button', { name: '移到已結束' })).toBeDisabled()
  }
}

export const Selected: Story = {
  play: async ({ args }) => {
    await userEvent.click(await screen.findByRole('radio', { name: '主動放棄' }))
    await userEvent.click(screen.getByRole('button', { name: '移到已結束' }))
    await expect(args.onConfirm).toHaveBeenCalledExactlyOnceWith('withdrawn')
  }
}

export const CancelWithKeyboard: Story = {
  play: async ({ args }) => {
    await screen.findByRole('dialog')
    await userEvent.keyboard('{Escape}')
    await expect(args.onCancel).toHaveBeenCalledOnce()
    await expect(args.onConfirm).not.toHaveBeenCalled()
  }
}
