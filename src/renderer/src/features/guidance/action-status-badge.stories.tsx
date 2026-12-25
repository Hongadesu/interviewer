import type { Meta, StoryObj } from '@storybook/react-vite'
import { ACTION_STATUSES } from '@shared/guidance'
import { ActionStatusBadge } from './action-status-badge'

const meta = {
  title: 'Guidance/ActionStatusBadge',
  component: ActionStatusBadge,
  args: { status: 'needs_action' },
  render: () => (
    <div className="flex flex-wrap gap-2 bg-background p-3">
      {ACTION_STATUSES.map((status) => (
        <ActionStatusBadge key={status} status={status} />
      ))}
    </div>
  )
} satisfies Meta<typeof ActionStatusBadge>

export default meta
type Story = StoryObj<typeof meta>

export const AllStatuses: Story = {}

export const Dark: Story = { globals: { theme: 'dark' } }
