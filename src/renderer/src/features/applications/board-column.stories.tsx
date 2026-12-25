import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ApplicationSummary } from '@shared/applications'
import { expect, fn, userEvent, within } from 'storybook/test'
import { ApplicationCard } from './application-card'
import { ApplicationCardMenu } from './application-card-menu'
import { BoardColumn } from './board-column'
import { buildApplication, STORY_NOW } from './story-fixtures'

function renderCards(applications: ApplicationSummary[]): React.JSX.Element[] {
  return applications.map((application) => (
    <ApplicationCard
      key={application.id}
      application={application}
      now={STORY_NOW}
      onOpen={fn()}
      menu={
        <ApplicationCardMenu
          company={application.company}
          stage={application.stage}
          onMoveToStage={fn()}
          onDelete={fn()}
        />
      }
    />
  ))
}

const applications = [
  buildApplication({ id: 1 }),
  buildApplication({
    id: 2,
    company: 'XX設計',
    title: 'UI 工程師',
    stageEnteredAt: STORY_NOW.toISOString()
  }),
  buildApplication({ id: 3, company: 'Northwind', title: 'Full-stack Developer' })
]

const closedApplications = [
  buildApplication({ id: 4, company: '山丘數據', stage: 'closed', outcome: 'rejected' }),
  buildApplication({ id: 5, company: 'Contoso', stage: 'closed', outcome: 'declined' })
]

const meta = {
  title: 'Applications/BoardColumn',
  component: BoardColumn,
  args: { stage: 'applied', count: applications.length, children: renderCards(applications) },
  argTypes: { children: { control: false } },
  decorators: [
    (Story) => (
      <div className="flex h-120 w-64">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof BoardColumn>

export default meta
type Story = StoryObj<typeof meta>

export const WithCards: Story = {}

export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div className="flex w-40">
        <Story />
      </div>
    )
  ]
}

export const Empty: Story = { args: { stage: 'offer', count: 0, children: undefined } }

export const DropTarget: Story = { args: { isDropTarget: true } }

export const Highlighted: Story = { args: { isHighlighted: true } }

export const HighlightedDark: Story = {
  args: { isHighlighted: true },
  globals: { theme: 'dark' }
}

export const HighlightedWithoutCards: Story = {
  args: { stage: 'offer', count: 0, children: undefined, isHighlighted: true }
}

export const ManyCards: Story = {
  args: {
    count: 20,
    children: renderCards(
      Array.from({ length: 20 }, (_, index) =>
        buildApplication({ id: index + 1, company: `公司 ${index + 1}` })
      )
    )
  }
}

export const Collapsible: Story = {
  args: {
    stage: 'closed',
    count: closedApplications.length,
    children: renderCards(closedApplications),
    isCollapsed: true,
    onCollapsedChange: fn()
  },
  render: function CollapsibleColumn(args) {
    const [isCollapsed, setIsCollapsed] = useState(args.isCollapsed)
    return (
      <BoardColumn
        {...args}
        isCollapsed={isCollapsed}
        onCollapsedChange={(next) => {
          args.onCollapsedChange?.(next)
          setIsCollapsed(next)
        }}
      />
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: '展開已結束，2 筆' }))
    await expect(canvas.getByText('山丘數據')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: '收合已結束' }))
    await expect(canvas.queryByText('山丘數據')).not.toBeInTheDocument()
  }
}

export const CollapsedDropTarget: Story = {
  args: {
    stage: 'closed',
    count: 2,
    children: undefined,
    isCollapsed: true,
    isDropTarget: true,
    onCollapsedChange: fn()
  }
}
