import type { Meta, StoryObj } from '@storybook/react-vite'
import { EVENT_TYPES } from '@shared/events'
import { expect, fn, userEvent, within } from 'storybook/test'
import { CALENDAR_EVENTS, STORY_NOW } from '@/features/events/story-fixtures'
import { AgendaList } from './agenda-list'
import { AGENDA, buildAgenda, buildDay } from './story-fixtures'

const MANY_PASSED = buildAgenda([
  ...buildDay(-3, [...EVENT_TYPES]),
  ...buildDay(-2, [...EVENT_TYPES]),
  ...CALENDAR_EVENTS
])

const meta = {
  title: 'Today/AgendaList',
  component: AgendaList,
  args: { agenda: AGENDA, now: STORY_NOW, onOpen: fn(), onAction: fn() },
  decorators: [
    (Story) => (
      <div className="w-264 bg-background p-4">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof AgendaList>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getAllByRole('group')).toHaveLength(4)
    const today = within(canvas.getByRole('group', { name: '今天 12/24（週四）' }))
    await expect(today.getAllByRole('listitem')).toHaveLength(3)

    await userEvent.click(today.getByRole('button', { name: /遠山資訊/ }))
    await expect(args.onOpen).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: 6 }))
  }
}

export const ManyPassed: Story = {
  args: { agenda: MANY_PASSED },
  play: async ({ canvasElement }) => {
    const passed = within(within(canvasElement).getByRole('group', { name: '逾期' }))
    await expect(passed.getAllByRole('listitem')).toHaveLength(5)
    passed.getByRole('button', { name: '顯示其餘 5 筆：逾期' }).focus()
    await userEvent.keyboard('{Enter}')
    await expect(passed.getAllByRole('listitem')).toHaveLength(10)
  }
}

export const ClosedApplications: Story = {
  args: { agenda: buildAgenda(CALENDAR_EVENTS, STORY_NOW, 'closed') }
}

export const NoEvents: Story = { args: { agenda: buildAgenda([]) } }

export const Dark: Story = { args: { agenda: MANY_PASSED }, globals: { theme: 'dark' } }

export const NoEventsDark: Story = { ...NoEvents, globals: { theme: 'dark' } }
