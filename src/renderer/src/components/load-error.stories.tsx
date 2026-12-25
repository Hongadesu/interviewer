import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { LoadError } from './load-error'

const meta = {
  title: 'App/LoadError',
  component: LoadError,
  args: { title: '無法載入行程', message: '讀取資料時發生錯誤', onRetry: fn() }
} satisfies Meta<typeof LoadError>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '重試' }))
    await expect(args.onRetry).toHaveBeenCalledOnce()
  }
}
