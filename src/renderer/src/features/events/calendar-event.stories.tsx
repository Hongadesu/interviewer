import type { Meta, StoryObj } from '@storybook/react-vite'
import { EVENT_TYPES } from '@shared/events'
import { CalendarEvent } from './calendar-event'
import { buildEvent } from './story-fixtures'

const meta = {
  title: 'Events/CalendarEvent',
  component: CalendarEvent,
  args: {
    event: buildEvent(),
    status: 'upcoming',
    startText: '14:00',
    endText: '15:00',
    layout: 'row'
  },
  // Shows both layouts at the size they have in the calendar.
  render: (args) => (
    <div className="flex items-start gap-6">
      <div className="w-44">
        <CalendarEvent {...args} layout="row" />
      </div>
      <div className="h-14 w-36">
        <CalendarEvent {...args} layout="column" />
      </div>
    </div>
  )
} satisfies Meta<typeof CalendarEvent>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Types: Story = {
  render: () => (
    <div className="flex w-44 flex-col gap-2">
      {EVENT_TYPES.map((type) => (
        <CalendarEvent
          key={type}
          event={buildEvent({ type })}
          status="upcoming"
          startText={type === 'interview' || type === 'assessment' ? '14:00' : undefined}
          layout="row"
        />
      ))}
    </div>
  )
}

export const Pending: Story = { args: { status: 'pending' } }

export const Overdue: Story = {
  args: { event: buildEvent({ type: 'deadline', title: '繳交作業' }), status: 'overdue' }
}

export const Completed: Story = { args: { status: 'completed' } }

export const Cancelled: Story = { args: { status: 'cancelled' } }

export const Conflicting: Story = {
  args: { conflicts: [buildEvent({ id: 2, company: '遠山資訊', round: 2 })] }
}

export const LongNames: Story = {
  args: {
    event: buildEvent({
      company: '台灣國際數位創新整合行銷科技股份有限公司',
      title: '跨部門主管與人資聯合面談'
    }),
    status: 'pending',
    conflicts: [buildEvent({ id: 2, company: '遠山資訊' })]
  }
}

export const Dragging: Story = { args: { isDragging: true } }
