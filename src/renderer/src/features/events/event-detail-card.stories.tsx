import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test'
import { EventDetailCard } from './event-detail-card'
import {
  allDay,
  APPLICATION_EVENTS,
  at,
  between,
  buildEvent,
  buildEventDetail,
  STORY_NOW
} from './story-fixtures'

const meta = {
  title: 'Events/EventDetailCard',
  component: EventDetailCard,
  args: {
    event: APPLICATION_EVENTS[2],
    now: STORY_NOW,
    onEdit: fn(),
    onRecordResult: fn(),
    onComplete: fn(),
    onReopen: fn(),
    onCancel: fn(),
    onDelete: fn(),
    onExport: fn()
  },
  decorators: [
    (Story) => (
      <div className="w-[28rem]">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof EventDetailCard>

export default meta
type Story = StoryObj<typeof meta>

const PAST = between([12, 23, 14], [12, 23, 15])

async function openMenu(canvasElement: HTMLElement): Promise<void> {
  within(canvasElement).getByRole('button', { name: '行程的更多操作' }).focus()
  await userEvent.keyboard('{Enter}')
  await screen.findByRole('menu')
}

async function chooseMenuItem(name: string): Promise<void> {
  await userEvent.click(screen.getByRole('menuitem', { name }))
  await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
}

export const UpcomingInterview: Story = {
  play: async ({ args, canvasElement }) => {
    await expect(within(canvasElement).getByRole('link', { name: '開啟會議連結' })).toHaveAttribute(
      'href',
      'https://meet.example.com/abc'
    )
    await openMenu(canvasElement)
    await expect(screen.getByRole('menuitem', { name: '記錄結果' })).toHaveAttribute(
      'aria-disabled',
      'true'
    )
    await chooseMenuItem('取消行程')
    await expect(args.onCancel).toHaveBeenCalledOnce()
  }
}

export const ExportToCalendar: Story = {
  play: async ({ args, canvasElement }) => {
    await openMenu(canvasElement)
    await waitFor(() =>
      expect(screen.getByRole('menu')).toContainElement(document.activeElement as HTMLElement)
    )
    screen.getByRole('menuitem', { name: '匯出到行事曆' }).focus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    await expect(args.onExport).toHaveBeenCalledOnce()
  }
}

export const MenuOpenDark: Story = {
  globals: { theme: 'dark' },
  play: async ({ canvasElement }) => {
    await openMenu(canvasElement)
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: '匯出到行事曆' })).toBeVisible()
    )
  }
}

export const RequiredFieldsOnly: Story = { args: { event: buildEventDetail() } }

export const InterviewInProgress: Story = {
  args: { event: buildEventDetail({ schedule: between([12, 24, 9, 30], [12, 24, 10, 30]) }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('即將到來')).toBeVisible()
    await expect(canvas.queryByRole('button', { name: '記錄結果' })).not.toBeInTheDocument()
  }
}

export const PendingInterview: Story = {
  args: { event: buildEventDetail({ schedule: PAST }) },
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '記錄結果' }))
    await expect(args.onRecordResult).toHaveBeenCalledOnce()
  }
}

export const CompletedInterview: Story = {
  args: { event: APPLICATION_EVENTS[0] },
  play: async ({ args, canvasElement }) => {
    await openMenu(canvasElement)
    await expect(screen.queryByRole('menuitem', { name: '匯出到行事曆' })).not.toBeInTheDocument()
    await chooseMenuItem('恢復為未完成')
    await expect(args.onReopen).toHaveBeenCalledOnce()
  }
}

export const Cancelled: Story = { args: { event: APPLICATION_EVENTS[4] } }

export const Conflicting: Story = {
  args: { conflicts: [buildEvent({ id: 2, company: '遠山資訊', type: 'assessment' })] }
}

export const PendingAssessment: Story = {
  args: { event: buildEventDetail({ type: 'assessment', title: '線上測驗', schedule: PAST }) },
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '標記完成' }))
    await expect(args.onComplete).toHaveBeenCalledOnce()
  }
}

export const UpcomingDeadline: Story = {
  args: {
    event: buildEventDetail({
      type: 'deadline',
      title: '回覆 Offer',
      schedule: allDay('2026-12-30')
    })
  },
  play: async ({ args, canvasElement }) => {
    await openMenu(canvasElement)
    await chooseMenuItem('標記完成')
    await expect(args.onComplete).toHaveBeenCalledOnce()
  }
}

export const OverdueFollowUp: Story = {
  args: {
    event: buildEventDetail({ type: 'follow_up', title: '詢問進度', schedule: at([12, 23, 17]) })
  }
}

export const Updating: Story = {
  args: { event: buildEventDetail({ schedule: PAST }), isPending: true }
}
