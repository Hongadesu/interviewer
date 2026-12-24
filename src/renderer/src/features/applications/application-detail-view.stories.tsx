import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { ApplicationDetailSheet } from './application-detail-sheet'
import { ApplicationDetailError, ApplicationDetailLoading } from './application-detail-status'
import { ApplicationDetailView } from './application-detail-view'
import { buildApplicationDetail, COMPLETE_APPLICATION } from './story-fixtures'

const onClose = fn()

const meta = {
  title: 'Applications/ApplicationDetail',
  component: ApplicationDetailView,
  args: { application: COMPLETE_APPLICATION, onEdit: fn(), onDelete: fn() },
  decorators: [
    (Story) => (
      <ApplicationDetailSheet open onClose={onClose}>
        <Story />
      </ApplicationDetailSheet>
    )
  ]
} satisfies Meta<typeof ApplicationDetailView>

export default meta
type Story = StoryObj<typeof meta>

export const Complete: Story = {
  play: async ({ args }) => {
    await expect(await screen.findByRole('link', { name: '開啟職缺頁面' })).toHaveAttribute(
      'href',
      COMPLETE_APPLICATION.url
    )
    await userEvent.click(screen.getByRole('button', { name: '編輯' }))
    await expect(args.onEdit).toHaveBeenCalledOnce()
  }
}

export const RequiredFieldsOnly: Story = { args: { application: buildApplicationDetail() } }

export const Closed: Story = {
  args: {
    application: buildApplicationDetail({
      stage: 'closed',
      outcome: 'declined',
      stageChanges: [
        ...buildApplicationDetail().stageChanges,
        {
          id: 2,
          fromStage: 'applied',
          toStage: 'closed',
          outcome: 'declined',
          changedAt: new Date(2026, 11, 23, 10).toISOString()
        }
      ]
    })
  }
}

export const LongDescription: Story = {
  args: {
    application: {
      ...COMPLETE_APPLICATION,
      description: Array.from(
        { length: 30 },
        (_, index) => `${index + 1}. 與設計、後端團隊合作，持續改善產品體驗。`
      ).join('\n')
    }
  },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: '顯示全部' }))
    await expect(screen.getByRole('button', { name: '收合' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    await userEvent.click(screen.getByRole('button', { name: '收合' }))
  }
}

export const Loading: Story = { render: () => <ApplicationDetailLoading /> }

const onRetry = fn()

export const LoadFailed: Story = {
  render: () => <ApplicationDetailError message="讀取資料時發生錯誤" onRetry={onRetry} />,
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: '重試' }))
    await expect(onRetry).toHaveBeenCalledOnce()
  }
}
