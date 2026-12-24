import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { EditEventDialog } from './edit-event-dialog'
import { APPLICATION_EVENTS, between, CALENDAR_EVENTS, STORY_NOW } from './story-fixtures'

const meta = {
  title: 'Events/EditEventDialog',
  component: EditEventDialog,
  args: {
    open: true,
    event: APPLICATION_EVENTS[2],
    events: CALENDAR_EVENTS,
    now: STORY_NOW,
    onSubmit: fn(),
    onClose: fn(),
    onDirtyChange: fn()
  }
} satisfies Meta<typeof EditEventDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Interview: Story = {
  play: async ({ args }) => {
    const title = await screen.findByRole('textbox', { name: '名稱' })
    await userEvent.clear(title)
    await userEvent.type(title, '技術面')
    await expect(args.onDirtyChange).toHaveBeenLastCalledWith(true)
    await userEvent.keyboard('{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledExactlyOnceWith({
      title: '技術面',
      interview: APPLICATION_EVENTS[2].interview
    })
  }
}

export const CompletedInterview: Story = {
  args: { event: APPLICATION_EVENTS[0] },
  play: async () => {
    await expect(await screen.findByLabelText('日期')).toBeDisabled()
    await expect(screen.getByRole('textbox', { name: '回顧' })).toBeEnabled()
  }
}

export const OverSeveralDays: Story = {
  args: {
    event: {
      ...APPLICATION_EVENTS[1],
      completedAt: null,
      schedule: between([12, 26, 9], [12, 29, 18])
    }
  },
  play: async () => {
    await expect(await screen.findByLabelText('結束（3 天後）')).toHaveValue('18:00')
  }
}

export const Deadline: Story = { args: { event: APPLICATION_EVENTS[3] } }

export const Saving: Story = { args: { isSaving: true } }

export const SaveFailed: Story = { args: { saveError: '無法儲存，請再試一次' } }
