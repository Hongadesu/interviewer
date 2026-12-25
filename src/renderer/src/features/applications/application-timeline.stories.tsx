import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import {
  allDay,
  APPLICATION_EVENTS,
  between,
  buildEventDetail
} from '@/features/events/story-fixtures'
import { ApplicationTimeline } from './application-timeline'
import { buildApplicationDetail, COMPLETE_APPLICATION, STORY_NOW } from './story-fixtures'

const meta = {
  title: 'Applications/ApplicationTimeline',
  component: ApplicationTimeline,
  args: {
    stageChanges: COMPLETE_APPLICATION.stageChanges,
    events: APPLICATION_EVENTS,
    now: STORY_NOW,
    onOpenEvent: fn()
  },
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof ApplicationTimeline>

export default meta
type Story = StoryObj<typeof meta>

export const StagesAndEvents: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const open = within(canvas.getByRole('list', { name: '未完成的行程' })).getAllByRole('listitem')
    await expect(open[0]).toHaveTextContent('主管面')
    await expect(open[1]).toHaveTextContent('寄感謝信')

    const history = within(canvas.getByRole('list', { name: '紀錄' })).getAllByRole('listitem')
    await expect(history.map((item) => item.textContent)).toEqual([
      expect.stringContaining('移到「面試階段」'),
      expect.stringContaining('線上測驗'),
      expect.stringContaining('補交作品集'),
      expect.stringContaining('人資面'),
      expect.stringContaining('移到「已投遞」'),
      expect.stringContaining('加入「收藏」')
    ])

    canvas.getByRole('button', { name: '第 2 輪 · 主管面' }).focus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onOpenEvent).toHaveBeenCalledWith(13)
  }
}

export const OpenedEvent: Story = { args: { openedEventId: 13 } }

export const StagesOnly: Story = { args: { events: [] } }

export const CreatedOnly: Story = {
  args: { stageChanges: buildApplicationDetail().stageChanges, events: [] }
}

export const OpenEventsOnly: Story = {
  args: {
    stageChanges: buildApplicationDetail().stageChanges,
    events: [
      buildEventDetail({ id: 1, schedule: between([12, 23, 14], [12, 23, 15]) }),
      buildEventDetail({ id: 2, type: 'deadline', schedule: allDay('2026-12-22') }),
      buildEventDetail({ id: 3, type: 'follow_up', schedule: allDay('2026-12-30') })
    ]
  }
}

export const ManyEntries: Story = {
  args: {
    events: Array.from({ length: 16 }, (_, index) =>
      buildEventDetail({
        id: index + 1,
        round: index + 1,
        schedule: between([12, index + 2, 14], [12, index + 2, 15]),
        completedAt: STORY_NOW.toISOString(),
        result: 'passed'
      })
    )
  }
}

export const Reopened: Story = {
  args: {
    events: [],
    stageChanges: [
      ...COMPLETE_APPLICATION.stageChanges,
      {
        id: 4,
        fromStage: 'interviewing',
        toStage: 'closed',
        outcome: 'ghosted',
        changedAt: new Date(2026, 11, 22, 10).toISOString()
      },
      {
        id: 5,
        fromStage: 'closed',
        toStage: 'interviewing',
        outcome: null,
        changedAt: new Date(2026, 11, 24, 10).toISOString()
      }
    ]
  }
}
