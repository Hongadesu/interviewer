import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { NoteList } from './note-list'

const createdAt = '2026-01-01T00:00:00.000Z'

const meta = {
  title: 'Notes/NoteList',
  component: NoteList,
  args: {
    notes: [
      { id: 2, title: '第二則', content: '較新的筆記', createdAt },
      { id: 1, title: '第一則', content: '較舊的筆記', createdAt }
    ],
    onRemove: fn()
  }
} satisfies Meta<typeof NoteList>

export default meta
type Story = StoryObj<typeof meta>

export const Loading: Story = { args: { notes: [], loading: true } }
export const Empty: Story = { args: { notes: [] } }
export const WithNotes: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '刪除 第二則' }))
    await expect(args.onRemove).toHaveBeenCalledWith(2)
  }
}
