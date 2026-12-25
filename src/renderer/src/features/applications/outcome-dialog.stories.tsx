import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { allDay, buildEvent, STORY_NOW } from '@/features/events/story-fixtures'
import { OutcomeDialog } from './outcome-dialog'

const meta = {
  title: 'Applications/OutcomeDialog',
  component: OutcomeDialog,
  args: { open: true, company: 'XX科技', onConfirm: fn(), onCancel: fn() }
} satisfies Meta<typeof OutcomeDialog>

export default meta

const upcomingEvents = [
  buildEvent({ id: 21, round: 2, title: '主管面' }),
  buildEvent({
    id: 22,
    type: 'follow_up',
    title: '詢問第二階段的系統設計作業是否已經收到',
    schedule: allDay('2026-12-30')
  })
]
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
    await expect(args.onConfirm).toHaveBeenCalledExactlyOnceWith('withdrawn', [])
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

export const SuggestedOutcome: Story = {
  args: { suggestedOutcome: 'ghosted' },
  play: async ({ args }) => {
    await expect(await screen.findByRole('radio', { name: '無回音' })).toBeChecked()
    await userEvent.click(screen.getByRole('button', { name: '移到已結束' }))
    await expect(args.onConfirm).toHaveBeenCalledExactlyOnceWith('ghosted', [])
  }
}

export const KeepUpcomingEvents: Story = {
  args: { suggestedOutcome: 'rejected', upcomingEvents, now: STORY_NOW },
  play: async ({ args }) => {
    await expect(
      await screen.findByRole('checkbox', { name: '同時取消 2 個未來行程' })
    ).not.toBeChecked()
    await userEvent.click(screen.getByRole('button', { name: '移到已結束' }))
    await expect(args.onConfirm).toHaveBeenCalledExactlyOnceWith('rejected', [])
  }
}

export const CancelUpcomingEvents: Story = {
  args: { suggestedOutcome: 'rejected', upcomingEvents, now: STORY_NOW },
  play: async ({ args }) => {
    const checkbox = await screen.findByRole('checkbox', { name: '同時取消 2 個未來行程' })
    checkbox.focus()
    await userEvent.keyboard(' ')
    await expect(checkbox).toBeChecked()
    await userEvent.click(screen.getByRole('button', { name: '移到已結束' }))
    await expect(args.onConfirm).toHaveBeenCalledExactlyOnceWith('rejected', [21, 22])
  }
}

export const Saving: Story = {
  args: { suggestedOutcome: 'rejected', upcomingEvents, now: STORY_NOW, isSaving: true },
  play: async ({ args }) => {
    await expect(await screen.findByRole('button', { name: '儲存中…' })).toBeDisabled()
    await userEvent.keyboard('{Escape}')
    await expect(args.onCancel).not.toHaveBeenCalled()
  }
}

export const SaveFailed: Story = {
  args: {
    suggestedOutcome: 'rejected',
    upcomingEvents,
    now: STORY_NOW,
    error: '要取消的行程已變更，請重新確認'
  }
}

export const Dark: Story = {
  args: { suggestedOutcome: 'rejected', upcomingEvents, now: STORY_NOW },
  globals: { theme: 'dark' }
}
