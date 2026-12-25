import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { STORY_NOW } from '@/features/events/story-fixtures'
import { GUIDANCE_EXAMPLES, type GuidanceExample } from '@/features/guidance/story-fixtures'
import { ApplicationList, type ApplicationListProps } from './application-list'

const COMPANIES = [
  '晴空軟體',
  '海島設計',
  '山丘數據',
  '晨光電商',
  '遠山資訊',
  '小島遊戲',
  'Northwind',
  'Contoso'
]

function buildItems(examples: GuidanceExample[]): ApplicationListProps['items'] {
  return examples.map(({ application, guidance }, index) => ({
    application: { ...application, id: index + 1, company: COMPANIES[index] },
    guidance,
    otherEventCount: index === 0 ? 2 : 0
  }))
}

const {
  deadlinePassed,
  followUpPassed,
  interviewEnded,
  interviewWhileApplied,
  interviewFailed,
  noReply,
  resultOverdue
} = GUIDANCE_EXAMPLES

const FEW = buildItems([deadlinePassed, interviewEnded, interviewWhileApplied])
const MANY = buildItems([
  deadlinePassed,
  followUpPassed,
  interviewEnded,
  interviewEnded,
  interviewWhileApplied,
  interviewWhileApplied,
  interviewFailed,
  interviewFailed
])

const meta = {
  title: 'Today/ApplicationList',
  component: ApplicationList,
  args: {
    title: '需要處理',
    items: FEW,
    emptyMessage: '目前都處理完了',
    now: STORY_NOW,
    onOpen: fn(),
    onAction: fn()
  },
  decorators: [
    (Story) => (
      <div className="w-264 bg-background p-4">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof ApplicationList>

export default meta
type Story = StoryObj<typeof meta>

export const NeedsAction: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.queryByRole('button', { name: /顯示其餘/ })).not.toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /^海島設計/ }))
    await expect(args.onOpen).toHaveBeenCalledExactlyOnceWith(2)
    await userEvent.click(canvas.getByRole('button', { name: '記錄結果：海島設計' }))
    await expect(args.onAction).toHaveBeenCalledExactlyOnceWith(FEW[1].application, {
      kind: 'record_result',
      eventId: 1
    })
  }
}

export const Stale: Story = {
  args: {
    title: '該追蹤',
    items: buildItems([noReply, resultOverdue]).map((item) => ({ ...item, otherEventCount: 0 }))
  }
}

export const MoreThanFive: Story = {
  args: { items: MANY },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getAllByRole('listitem')).toHaveLength(5)

    const expand = canvas.getByRole('button', { name: '顯示其餘 3 筆：需要處理' })
    expand.focus()
    await userEvent.keyboard('{Enter}')
    await expect(canvas.getAllByRole('listitem')).toHaveLength(8)
    const collapse = canvas.getByRole('button', { name: '收合：需要處理' })
    await expect(collapse).toHaveFocus()

    await userEvent.keyboard('{Enter}')
    await expect(canvas.getAllByRole('listitem')).toHaveLength(5)
  }
}

export const NothingToDo: Story = {
  args: { items: [] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('目前都處理完了')).toBeVisible()
  }
}

export const Dark: Story = { args: { items: MANY }, globals: { theme: 'dark' } }

export const NothingToDoDark: Story = { args: { items: [] }, globals: { theme: 'dark' } }
