import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, waitFor } from 'storybook/test'
import { CreateApplicationDialog } from './create-application-dialog'
import { buildApplication, STORY_NOW } from './story-fixtures'

async function chooseStage(name: string): Promise<void> {
  await userEvent.click(await screen.findByRole('combobox', { name: '階段' }))
  await userEvent.click(await screen.findByRole('option', { name }))
  await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
}

async function fillRequiredFields(company = '新創公司', title = '工程師'): Promise<void> {
  await userEvent.type(await screen.findByRole('combobox', { name: /^公司/ }), company)
  await userEvent.keyboard(`{Tab}${title}`)
}

const meta = {
  title: 'Applications/CreateApplicationDialog',
  component: CreateApplicationDialog,
  args: {
    open: true,
    now: STORY_NOW,
    existingApplications: [
      buildApplication(),
      buildApplication({ id: 2, company: 'XX設計', title: 'UI 工程師' }),
      buildApplication({ id: 3, company: 'Northwind', stage: 'closed', outcome: 'rejected' })
    ],
    onSubmit: fn(),
    onClose: fn()
  }
} satisfies Meta<typeof CreateApplicationDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Initial: Story = {}

export const AppliedStage: Story = {
  play: async () => {
    await chooseStage('已投遞')
    await expect(screen.getByLabelText('最後聯絡日期')).toHaveValue('2026-12-24')
  }
}

export const ClosedStage: Story = {
  play: async () => {
    await chooseStage('已結束')
    await waitFor(() => expect(screen.getByRole('radiogroup', { name: '結果' })).toBeVisible())
  }
}

export const CompanySuggestions: Story = {
  play: async () => {
    const company = await screen.findByRole('combobox', { name: /^公司/ })
    await userEvent.type(company, 'XX')
    await expect(await screen.findAllByRole('option')).toHaveLength(2)
  }
}

export const SelectSuggestionWithKeyboard: Story = {
  play: async ({ args }) => {
    const company = await screen.findByRole('combobox', { name: /^公司/ })
    await userEvent.type(company, 'XX設')
    await screen.findByRole('option', { name: 'XX設計' })
    await userEvent.keyboard('{ArrowDown}{Enter}')
    await expect(company).toHaveValue('XX設計')
    await expect(args.onSubmit).not.toHaveBeenCalled()
  }
}

export const PossibleDuplicate: Story = {
  play: async ({ args }) => {
    await fillRequiredFields('XX科技', '前端工程師')
    await expect(screen.getByRole('status')).toHaveTextContent('已有相同公司與職稱的應徵')
    await userEvent.click(screen.getByRole('button', { name: '新增' }))
    await expect(args.onSubmit).toHaveBeenCalledOnce()
  }
}

export const InvalidFields: Story = {
  play: async ({ args }) => {
    await userEvent.type(await screen.findByRole('textbox', { name: '連結' }), 'example.com')
    await userEvent.click(screen.getByRole('button', { name: '新增' }))

    await expect(screen.getAllByRole('alert')).toHaveLength(3)
    await waitFor(() => expect(screen.getByRole('combobox', { name: /^公司/ })).toHaveFocus())
    await expect(args.onSubmit).not.toHaveBeenCalled()
  }
}

export const MissingOutcome: Story = {
  play: async ({ args }) => {
    await fillRequiredFields()
    await chooseStage('已結束')
    await userEvent.click(screen.getByRole('button', { name: '新增' }))
    await expect(screen.getByRole('alert')).toHaveTextContent('請選擇結果')
    await expect(args.onSubmit).not.toHaveBeenCalled()
  }
}

export const SubmitWithKeyboard: Story = {
  play: async ({ args }) => {
    await waitFor(() => expect(screen.getByRole('combobox', { name: /^公司/ })).toHaveFocus())
    await userEvent.keyboard('新創公司{Tab}工程師{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledExactlyOnceWith({
      company: '新創公司',
      title: '工程師',
      url: '',
      stage: 'saved'
    })
  }
}

export const SubmitClosedApplication: Story = {
  play: async ({ args }) => {
    await fillRequiredFields()
    await chooseStage('已結束')
    await userEvent.click(screen.getByRole('radio', { name: '無回音' }))
    await userEvent.click(screen.getByRole('button', { name: '新增' }))
    await expect(args.onSubmit).toHaveBeenCalledExactlyOnceWith({
      company: '新創公司',
      title: '工程師',
      url: '',
      stage: 'closed',
      outcome: 'ghosted',
      lastContactDate: '2026-12-24'
    })
  }
}

export const Saving: Story = {
  args: { isSaving: true },
  play: async ({ args }) => {
    await screen.findByRole('dialog')
    await userEvent.keyboard('{Escape}')
    await expect(args.onClose).not.toHaveBeenCalled()
  }
}

export const SaveFailed: Story = {
  args: { saveError: '無法儲存，請再試一次' },
  play: async () => {
    await fillRequiredFields()
    await userEvent.click(screen.getByRole('button', { name: '新增' }))
    await expect(screen.getByRole('alert')).toHaveTextContent('無法儲存，請再試一次')
    await expect(screen.getByRole('combobox', { name: /^公司/ })).toHaveValue('新創公司')
  }
}
