import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test'
import { Button } from '@/components/ui/button'
import { GuideHint, type GuideHintProps } from './guide-hint'

const meta = {
  title: 'Onboarding/GuideHint',
  component: GuideHint,
  args: {
    target: null,
    text: '從這裡新增應徵，只需要公司和職稱，其他之後再補。',
    onClose: fn()
  },
  parameters: { layout: 'fullscreen' },
  render: (args) => <ButtonExample {...args} />
} satisfies Meta<typeof GuideHint>

export default meta
type Story = StoryObj<typeof meta>

function ButtonExample(props: GuideHintProps): React.JSX.Element {
  const [target, setTarget] = useState<Element | null>(null)
  return (
    <div className="flex h-80 items-center justify-center gap-4 bg-background">
      <Button ref={setTarget}>新增應徵</Button>
      <Button variant="outline">其他操作</Button>
      <GuideHint {...props} target={target} />
    </div>
  )
}

function CardExample(props: GuideHintProps): React.JSX.Element {
  const [target, setTarget] = useState<Element | null>(null)
  return (
    <div className="h-80 bg-background p-10">
      <article
        ref={setTarget}
        className="w-56 rounded-lg border bg-card p-3 text-sm text-card-foreground"
      >
        <button type="button" className="text-left font-medium outline-none">
          Acme
        </button>
        <p className="text-muted-foreground">Engineer</p>
      </article>
      <GuideHint {...props} target={target} />
    </div>
  )
}

function CornerExample(props: GuideHintProps): React.JSX.Element {
  const [target, setTarget] = useState<Element | null>(null)
  return (
    <div className="flex h-screen items-end justify-end bg-background p-4">
      <Button ref={setTarget}>新增行程</Button>
      <GuideHint {...props} target={target} />
    </div>
  )
}

export const OnButton: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const target = canvas.getByRole('button', { name: '新增應徵' })
    await waitFor(() => expect(screen.getByRole('note')).toBeVisible())
    await expect(target).toHaveFocus()
    await expect(target).toHaveAccessibleDescription(args.text)

    await userEvent.click(canvas.getByRole('button', { name: '其他操作' }))
    await expect(args.onClose).not.toHaveBeenCalled()
    await userEvent.keyboard('{Escape}')
    await expect(args.onClose).toHaveBeenCalledOnce()
  }
}

export const OnButtonDark: Story = {
  globals: { theme: 'dark' },
  play: async ({ args }) => {
    const close = await screen.findByRole('button', { name: '關閉提示' })
    close.focus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onClose).toHaveBeenCalledOnce()
  }
}

export const OnCard: Story = {
  args: { side: 'right', text: '應徵有進展時，拖曳這張卡片，或從「⋯」選單移到目前的階段。' },
  render: (args) => <CardExample {...args} />,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('button', { name: 'Acme' })).toHaveFocus())
  }
}

export const OnCardDark: Story = { ...OnCard, globals: { theme: 'dark' } }

export const NearEdge: Story = {
  render: (args) => <CornerExample {...args} />,
  play: async () => {
    const hint = await screen.findByRole('note')
    await waitFor(() => {
      const { right, bottom } = hint.getBoundingClientRect()
      expect(right).toBeLessThanOrEqual(window.innerWidth)
      expect(bottom).toBeLessThanOrEqual(window.innerHeight)
    })
  }
}

export const LongText: Story = {
  args: {
    text: '先新增一個進行中的應徵，只需要公司和職稱，其他之後再補。存好後會接著帶你安排面試，不用重新選擇。'
  }
}

export const Hidden: Story = {
  args: { isHidden: true },
  play: async ({ canvasElement }) => {
    const target = within(canvasElement).getByRole('button', { name: '新增應徵' })
    await expect(target).not.toHaveAttribute('data-guide-highlight')
    await expect(screen.queryByRole('note')).not.toBeInTheDocument()
  }
}
