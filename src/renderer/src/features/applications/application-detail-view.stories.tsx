import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { ApplicationDetailSheet } from './application-detail-sheet'
import { ApplicationDetailError, ApplicationDetailLoading } from './application-detail-status'
import { ApplicationDetailView } from './application-detail-view'
import { EventDetailCard } from '@/features/events/event-detail-card'
import { PreviousInterviews } from '@/features/events/previous-interviews'
import { APPLICATION_EVENTS } from '@/features/events/story-fixtures'
import { DetailGuidance } from '@/features/guidance/detail-guidance'
import { GUIDANCE_EXAMPLES } from '@/features/guidance/story-fixtures'
import { buildApplicationDetail, COMPLETE_APPLICATION, STORY_NOW } from './story-fixtures'

const onClose = fn()

const meta = {
  title: 'Applications/ApplicationDetail',
  component: ApplicationDetailView,
  args: {
    application: { ...COMPLETE_APPLICATION, events: APPLICATION_EVENTS },
    now: STORY_NOW,
    onEdit: fn(),
    onDelete: fn(),
    onAddEvent: fn(),
    onOpenEvent: fn()
  },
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

    await userEvent.click(screen.getByRole('button', { name: '新增行程' }))
    await expect(args.onAddEvent).toHaveBeenCalledOnce()
    await userEvent.click(screen.getByRole('button', { name: '第 2 輪 · 主管面' }))
    await expect(args.onOpenEvent).toHaveBeenCalledWith(13)
  }
}

export const OpenedEvent: Story = {
  args: {
    openedEventId: 13,
    eventSection: (
      <>
        <EventDetailCard
          event={APPLICATION_EVENTS[2]}
          now={STORY_NOW}
          onEdit={fn()}
          onRecordResult={fn()}
          onComplete={fn()}
          onReopen={fn()}
          onCancel={fn()}
          onDelete={fn()}
        />
        <PreviousInterviews current={APPLICATION_EVENTS[2]} events={APPLICATION_EVENTS} />
      </>
    )
  },
  play: async () => {
    // Notes from earlier rounds and the job description must not need another click.
    await expect(await screen.findByText(/兩週內安排技術面/)).toBeVisible()
    await expect(screen.getByText(/負責產品前端架構/)).toBeVisible()
  }
}

export const WithGuidance: Story = {
  args: {
    guidanceSection: (
      <DetailGuidance
        guidance={GUIDANCE_EXAMPLES.interviewPassed.guidance}
        now={STORY_NOW}
        onAction={fn()}
      />
    )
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
