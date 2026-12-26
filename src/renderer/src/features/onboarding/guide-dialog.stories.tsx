import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, waitFor } from 'storybook/test'
import { GuideDialog } from './guide-dialog'

const meta = {
  title: 'Onboarding/GuideDialog',
  component: GuideDialog,
  args: { open: true, onSelect: fn(), onRetry: fn(), onClose: fn() }
} satisfies Meta<typeof GuideDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args }) => {
    await screen.findByRole('dialog', { name: '想從哪裡開始？' })
    await waitFor(() => expect(screen.getByRole('button', { name: /^記錄應徵資訊/ })).toHaveFocus())
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    await expect(args.onSelect).toHaveBeenCalledExactlyOnceWith('progress')

    await userEvent.keyboard('{Escape}')
    await expect(args.onClose).toHaveBeenCalledOnce()
  }
}

export const Dark: Story = { globals: { theme: 'dark' } }

export const WithoutActiveApplication: Story = {
  args: { unavailable: ['progress', 'schedule'] },
  play: async ({ args }) => {
    await userEvent.click(
      await screen.findByRole('button', { name: /安排面試.*需要先有一個進行中的應徵/ })
    )
    await expect(args.onSelect).toHaveBeenCalledExactlyOnceWith('schedule')
  }
}

export const WithoutActiveApplicationDark: Story = {
  args: WithoutActiveApplication.args,
  globals: { theme: 'dark' }
}

export const Checking: Story = {
  args: { isChecking: true },
  play: async ({ args }) => {
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('檢查中…'))
    screen.getByRole('button', { name: /^更新進度/ }).focus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onSelect).not.toHaveBeenCalled()
  }
}

export const CheckingDark: Story = { args: { isChecking: true }, globals: { theme: 'dark' } }

export const Failed: Story = {
  args: { error: '發生未預期的錯誤，請再試一次' },
  play: async ({ args }) => {
    await userEvent.click(await screen.findByRole('button', { name: '重試' }))
    await expect(args.onRetry).toHaveBeenCalledOnce()
  }
}

export const FailedDark: Story = { args: Failed.args, globals: { theme: 'dark' } }
