import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { DiscardChangesDialog } from './discard-changes-dialog'

const meta = {
  title: 'Applications/DiscardChangesDialog',
  component: DiscardChangesDialog,
  args: { open: true, onDiscard: fn(), onKeepEditing: fn() }
} satisfies Meta<typeof DiscardChangesDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const KeepEditing: Story = {
  play: async ({ args }) => {
    await userEvent.click(await screen.findByRole('button', { name: '繼續編輯' }))
    await expect(args.onKeepEditing).toHaveBeenCalledOnce()
    await expect(args.onDiscard).not.toHaveBeenCalled()
  }
}
