import type { Meta, StoryObj } from '@storybook/react-vite'
import type { Stage } from '@shared/applications'
import type { EventSummary } from '@shared/events'
import type { AgendaItem } from '@shared/today'
import { expect, fn, userEvent, within } from 'storybook/test'
import {
  allDay,
  at,
  between,
  buildEvent,
  STORY_NOW,
  STORY_TODAY
} from '@/features/events/story-fixtures'
import { EventRow, type EventRowProps } from './event-row'
import { buildAgenda } from './story-fixtures'

function buildItem(
  overrides: Partial<EventSummary>,
  others: EventSummary[] = [],
  stage?: Stage
): AgendaItem {
  const { passed, days } = buildAgenda([buildEvent(overrides), ...others], STORY_NOW, stage)
  return [...passed, ...days.flatMap(({ items }) => items)].find(({ event }) => event.id === 1)!
}

const VIDEO = { format: 'video', location: 'https://meet.example.com/abc' } as const
const AFTERNOON = between([12, 24, 14], [12, 24, 15])

const STATES = {
  videoInterview: {
    item: buildItem({ ...VIDEO, round: 2, title: '主管面', schedule: AFTERNOON }),
    groupDate: STORY_TODAY
  },
  onsiteInterview: {
    item: buildItem({
      format: 'onsite',
      location: 'https://maps.example.com/office',
      schedule: AFTERNOON
    }),
    groupDate: STORY_TODAY
  },
  conflict: {
    item: buildItem({ ...VIDEO, schedule: AFTERNOON }, [
      buildEvent({
        id: 2,
        company: '遠山資訊',
        type: 'assessment',
        title: '線上測驗',
        schedule: between([12, 24, 14, 30], [12, 24, 15, 30])
      })
    ]),
    groupDate: STORY_TODAY
  },
  allDay: {
    item: buildItem({ type: 'deadline', title: '回覆 Offer', schedule: allDay('2026-12-25') }),
    groupDate: '2026-12-25'
  },
  untitled: {
    item: buildItem({ type: 'follow_up', schedule: at([12, 24, 17]) }),
    groupDate: STORY_TODAY
  },
  inProgress: {
    item: buildItem({ ...VIDEO, schedule: between([12, 24, 9, 30], [12, 24, 10, 30]) }),
    groupDate: STORY_TODAY
  },
  inProgressSinceYesterday: {
    item: buildItem({
      type: 'assessment',
      title: '線上測驗',
      schedule: between([12, 23, 20], [12, 24, 20])
    }),
    groupDate: STORY_TODAY
  },
  pending: {
    item: buildItem({ ...VIDEO, round: 2, schedule: between([12, 22, 14], [12, 22, 15]) })
  },
  overdue: {
    item: buildItem({ type: 'deadline', title: '投遞截止', schedule: allDay('2026-12-22') })
  },
  closedApplication: {
    item: buildItem({ ...VIDEO, schedule: AFTERNOON }, [], 'closed'),
    groupDate: STORY_TODAY
  },
  longNames: {
    item: buildItem({
      ...VIDEO,
      company: '台灣超級無敵長名稱國際數位科技整合行銷股份有限公司台北信義分公司第二辦公室',
      title: '與設計系統、無障礙與平台工程團隊的跨部門技術討論與實作面試',
      schedule: between([12, 24, 9], [12, 24, 11])
    }),
    groupDate: STORY_TODAY
  }
} satisfies Record<string, Pick<EventRowProps, 'item' | 'groupDate'>>

const meta = {
  title: 'Today/EventRow',
  component: EventRow,
  args: { ...STATES.videoInterview, now: STORY_NOW, onOpen: fn(), onAction: fn() },
  decorators: [
    (Story) => (
      <div className="w-240 bg-card text-sm text-card-foreground">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof EventRow>

export default meta
type Story = StoryObj<typeof meta>

export const VideoInterview: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('14:00–15:00')).toBeVisible()
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: /第 2 輪 · 主管面/ })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onOpen).toHaveBeenCalledOnce()

    await userEvent.tab()
    const link = canvas.getByRole('link', { name: '開啟會議連結：XX科技' })
    await expect(link).toHaveFocus()
    await expect(link).toHaveAttribute('href', VIDEO.location)
  }
}

export const OnsiteInterview: Story = {
  args: STATES.onsiteInterview,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('link')).not.toBeInTheDocument()
  }
}

export const Conflict: Story = {
  args: STATES.conflict,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('與 遠山資訊 線上測驗 衝突')).toBeVisible()
  }
}

export const AllDay: Story = { args: STATES.allDay }

export const Untitled: Story = { args: STATES.untitled }

export const InProgress: Story = {
  args: STATES.inProgress,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.queryByText('進行中')).not.toBeInTheDocument()
    await expect(canvas.getByRole('link', { name: /開啟會議連結/ })).toBeVisible()
  }
}

export const InProgressSinceYesterday: Story = {
  args: STATES.inProgressSinceYesterday,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('12/23（週三）')).toBeVisible()
  }
}

export const Pending: Story = { args: { ...STATES.pending, groupDate: undefined } }

export const Overdue: Story = { args: { ...STATES.overdue, groupDate: undefined } }

export const ClosedApplication: Story = {
  args: STATES.closedApplication,
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('應徵已結束，第 1 輪面試應在「面試階段」')).toBeVisible()
    await userEvent.tab()
    await userEvent.tab()
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: '移到「面試階段」：XX科技' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onAction).toHaveBeenCalledExactlyOnceWith({
      kind: 'move',
      stage: 'interviewing'
    })
    await expect(args.onOpen).not.toHaveBeenCalled()
  }
}

export const LongNames: Story = { args: STATES.longNames }

export const Dark: Story = {
  globals: { theme: 'dark' },
  render: (args) => (
    <div className="divide-y">
      {Object.entries(STATES).map(([name, state]) => (
        <EventRow key={name} {...args} groupDate={undefined} {...state} />
      ))}
    </div>
  )
}
