import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { NoteForm } from './note-form'

const meta = {
  title: 'Notes/NoteForm',
  component: NoteForm,
  args: { onSubmit: fn(async () => true) }
} satisfies Meta<typeof NoteForm>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Pending: Story = { args: { pending: true } }

export const Submitted: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.type(canvas.getByLabelText('標題'), '新筆記')
    await userEvent.type(canvas.getByLabelText('內容'), '內容')
    await userEvent.click(canvas.getByRole('button', { name: '新增' }))

    await expect(args.onSubmit).toHaveBeenCalledWith({ title: '新筆記', content: '內容' })
    await waitFor(() => expect(canvas.getByLabelText('標題')).toHaveValue(''))
  }
}
