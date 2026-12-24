import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { RecordResultDialog } from './record-result-dialog'
import { APPLICATION_EVENTS } from './story-fixtures'

const meta = {
  title: 'Events/RecordResultDialog',
  component: RecordResultDialog,
  args: {
    open: true,
    event: APPLICATION_EVENTS[2],
    onSubmit: fn(),
    onClose: fn(),
    onDirtyChange: fn()
  }
} satisfies Meta<typeof RecordResultDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Unselected: Story = {
  play: async () => {
    await expect(await screen.findByRole('button', { name: '儲存' })).toBeDisabled()
  }
}

export const Passed: Story = {
  play: async ({ args }) => {
    await userEvent.click(await screen.findByRole('radio', { name: '通過' }))
    await userEvent.click(screen.getByRole('button', { name: '儲存' }))
    await expect(args.onSubmit).toHaveBeenCalledExactlyOnceWith({ result: 'passed', review: '' })
  }
}

export const Failed: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('radio', { name: '未通過' }))
  }
}

export const WaitingWithReview: Story = {
  play: async ({ args }) => {
    const passed = await screen.findByRole('radio', { name: '通過' })
    passed.focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{Tab}問了效能調校')
    await expect(args.onDirtyChange).toHaveBeenLastCalledWith(true)
    await userEvent.keyboard('{Tab}{Tab}{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledExactlyOnceWith({
      result: 'waiting',
      review: '問了效能調校'
    })
  }
}

export const UpdateExistingResult: Story = {
  args: { event: { ...APPLICATION_EVENTS[0], result: 'waiting' } }
}

export const Saving: Story = {
  args: { event: APPLICATION_EVENTS[0], isSaving: true },
  play: async ({ args }) => {
    await screen.findByRole('dialog')
    await userEvent.keyboard('{Escape}')
    await expect(args.onClose).not.toHaveBeenCalled()
  }
}

export const SaveFailed: Story = {
  args: { event: APPLICATION_EVENTS[0], saveError: '無法儲存，請再試一次' }
}
