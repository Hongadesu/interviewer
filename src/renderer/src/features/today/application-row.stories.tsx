import type { Meta, StoryObj } from '@storybook/react-vite'
import type { GuidedApplication } from '@shared/today'
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test'
import { STORY_NOW } from '@/features/events/story-fixtures'
import { GUIDANCE_EXAMPLES, type GuidanceExample } from '@/features/guidance/story-fixtures'
import { ApplicationRow } from './application-row'

function toItem(
  { application, guidance }: GuidanceExample,
  overrides: Partial<GuidedApplication> = {}
): GuidedApplication {
  return { application, guidance, otherEventCount: 0, ...overrides }
}

const { interviewEnded, interviewFailed, interviewWhileApplied, noReply } = GUIDANCE_EXAMPLES

const STATES = {
  severalActions: toItem(interviewEnded),
  singleAction: toItem(interviewFailed),
  otherEvents: toItem(interviewEnded, { otherEventCount: 2 }),
  misplacedEvent: toItem(interviewWhileApplied),
  stale: toItem(noReply),
  longNames: toItem(interviewEnded, {
    application: {
      ...interviewEnded.application,
      company: '台灣超級無敵長名稱國際數位科技整合行銷股份有限公司台北信義分公司第二辦公室',
      title: 'Senior Frontend Engineer, Design Systems and Accessibility Platform'
    },
    otherEventCount: 1
  })
} satisfies Record<string, GuidedApplication>

const meta = {
  title: 'Today/ApplicationRow',
  component: ApplicationRow,
  args: { item: STATES.severalActions, now: STORY_NOW, onOpen: fn(), onAction: fn() },
  decorators: [
    (Story) => (
      <div className="w-240 bg-card text-sm text-card-foreground">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof ApplicationRow>

export default meta
type Story = StoryObj<typeof meta>

/** Keys are ignored until the menu has received focus. */
async function waitForMenuFocus(): Promise<void> {
  const [first] = await screen.findAllByRole('menuitem')
  await waitFor(() => expect(first).toHaveFocus())
}

/** The accessibility check must not run while the menu is closing. */
async function waitForMenuToClose(): Promise<void> {
  await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
}

export const SeveralActions: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: /^XX科技/ })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onOpen).toHaveBeenCalledOnce()

    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: '記錄結果：XX科技' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onAction).toHaveBeenLastCalledWith({ kind: 'record_result', eventId: 1 })

    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: '其他操作：XX科技' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await waitForMenuFocus()
    await expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      '改期',
      '取消行程'
    ])
    await userEvent.keyboard('{Enter}')
    await expect(args.onAction).toHaveBeenLastCalledWith({ kind: 'reschedule', eventId: 1 })
    await expect(args.onOpen).toHaveBeenCalledOnce()
    await waitForMenuToClose()
  }
}

export const SingleAction: Story = {
  args: { item: STATES.singleAction },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: '結束應徵：XX科技' })).toBeVisible()
    await expect(canvas.queryByRole('button', { name: /其他操作/ })).not.toBeInTheDocument()
  }
}

export const OtherEvents: Story = { args: { item: STATES.otherEvents } }

export const MisplacedEvent: Story = { args: { item: STATES.misplacedEvent } }

export const Stale: Story = {
  args: { item: STATES.stale },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.tab()
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: '下一步：XX科技' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await waitForMenuFocus()
    await userEvent.keyboard('{End}{Enter}')
    await expect(args.onAction).toHaveBeenCalledExactlyOnceWith({
      kind: 'create_event',
      type: 'follow_up',
      daysFromNow: 7
    })
    await waitForMenuToClose()
  }
}

export const LongNames: Story = { args: { item: STATES.longNames } }

export const Pending: Story = {
  args: { isPending: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: '記錄結果：XX科技' })).toBeDisabled()
    await expect(canvas.getByRole('button', { name: '其他操作：XX科技' })).toBeDisabled()
  }
}

export const Dark: Story = {
  globals: { theme: 'dark' },
  render: (args) => (
    <div className="divide-y">
      {Object.entries(STATES).map(([name, item]) => (
        <ApplicationRow key={name} {...args} item={item} />
      ))}
      <ApplicationRow {...args} isPending />
    </div>
  )
}
