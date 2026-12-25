import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { DataSection } from './data-section'

const meta = {
  title: 'Settings/DataSection',
  component: DataSection,
  args: {
    hasRestorePoint: true,
    onExport: fn(),
    onChoose: fn(),
    onOpenRestorePoints: fn()
  },
  decorators: [
    (Story) => (
      <div className="max-w-2xl">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof DataSection>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: '匯出備份' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onExport).toHaveBeenCalledOnce()

    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: '選擇備份檔' })).toHaveFocus()
    await userEvent.keyboard(' ')
    await expect(args.onChoose).toHaveBeenCalledOnce()

    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    await expect(args.onOpenRestorePoints).toHaveBeenCalledOnce()
  }
}

export const Dark: Story = { globals: { theme: 'dark' } }

export const NeverRestored: Story = {
  args: { hasRestorePoint: false },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByRole('button', { name: '開啟資料夾' })
    ).not.toBeInTheDocument()
  }
}

export const Exporting: Story = {
  args: { isExporting: true },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const button = canvas.getByRole('button', { name: '匯出中…' })
    button.focus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onExport).not.toHaveBeenCalled()
    await expect(button).toHaveFocus()
    await expect(canvas.getByRole('button', { name: '選擇備份檔' })).toHaveAttribute(
      'aria-disabled',
      'true'
    )
  }
}

export const ReadingFile: Story = { args: { isChoosing: true } }

export const ExportFailed: Story = {
  args: { exportError: '無法寫入檔案：磁碟空間不足' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alert')).toHaveTextContent('磁碟空間不足')
  }
}

export const InvalidFile: Story = {
  args: { chooseError: '備份檔的內容不完整或有誤（行程第 2 筆）' }
}

export const InvalidFileDark: Story = {
  ...InvalidFile,
  globals: { theme: 'dark' }
}
