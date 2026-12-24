import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, waitFor } from 'storybook/test'
import { ApplicationDetailForm } from './application-detail-form'
import { ApplicationDetailSheet } from './application-detail-sheet'
import { COMPLETE_APPLICATION } from './story-fixtures'

const meta = {
  title: 'Applications/ApplicationDetailForm',
  component: ApplicationDetailForm,
  args: {
    initialValues: COMPLETE_APPLICATION,
    companySuggestions: ['XX科技', 'XX設計'],
    onSubmit: fn(),
    onCancel: fn(),
    onDirtyChange: fn()
  },
  decorators: [
    (Story) => (
      <ApplicationDetailSheet open onClose={fn()}>
        <Story />
      </ApplicationDetailSheet>
    )
  ]
} satisfies Meta<typeof ApplicationDetailForm>

export default meta
type Story = StoryObj<typeof meta>

export const Editing: Story = {}

export const SaveChanges: Story = {
  play: async ({ args }) => {
    const salary = await screen.findByRole('textbox', { name: '薪資' })
    await userEvent.clear(salary)
    await userEvent.type(salary, '面議')
    await expect(args.onDirtyChange).toHaveBeenLastCalledWith(true)

    await userEvent.click(screen.getByRole('combobox', { name: '工作形式' }))
    await userEvent.click(await screen.findByRole('option', { name: '未指定' }))
    await userEvent.click(screen.getByRole('button', { name: '儲存' }))

    const { company, title, url, location, source, description, notes } = COMPLETE_APPLICATION
    await expect(args.onSubmit).toHaveBeenCalledExactlyOnceWith({
      company,
      title,
      url,
      location,
      source,
      description,
      notes,
      salary: '面議',
      workMode: null
    })
  }
}

export const RevertedChanges: Story = {
  play: async ({ args }) => {
    const title = await screen.findByRole('textbox', { name: /^職稱/ })
    await userEvent.type(title, 'X')
    await userEvent.type(title, '{Backspace}')
    await expect(args.onDirtyChange).toHaveBeenLastCalledWith(false)
  }
}

export const InvalidFields: Story = {
  play: async ({ args }) => {
    const title = await screen.findByRole('textbox', { name: /^職稱/ })
    await userEvent.clear(title)
    await userEvent.click(screen.getByRole('button', { name: '儲存' }))
    await expect(screen.getByRole('alert')).toHaveTextContent('請輸入職稱')
    await waitFor(() => expect(title).toHaveFocus())
    await expect(args.onSubmit).not.toHaveBeenCalled()
  }
}

export const Saving: Story = { args: { isSaving: true } }

export const SaveFailed: Story = { args: { saveError: '無法儲存，請再試一次' } }
