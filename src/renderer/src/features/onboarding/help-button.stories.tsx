import type { Meta, StoryObj } from '@storybook/react-vite'
import { MoonIcon, PlusIcon } from 'lucide-react'
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test'
import { Button } from '@/components/ui/button'
import { HelpButton } from './help-button'

const COLLAPSED_WIDTH = 34

const meta = {
  title: 'Onboarding/HelpButton',
  component: HelpButton,
  args: {
    onClick: fn(),
    children: (
      <Button variant="outline" size="sm">
        <PlusIcon />
        新增應徵
      </Button>
    )
  },
  decorators: [
    (Story) => (
      <div className="flex items-center justify-end gap-4 border-b bg-background px-6 py-3">
        <Story />
        <Button variant="ghost" size="icon" aria-label="切換主題">
          <MoonIcon />
        </Button>
      </div>
    )
  ]
} satisfies Meta<typeof HelpButton>

export default meta
type Story = StoryObj<typeof meta>

function getWidth(button: HTMLElement): number {
  return button.getBoundingClientRect().width
}

/** Unlike `userEvent.hover`, tells React which control the pointer comes from. */
function movePointer(from: HTMLElement, to: HTMLElement): void {
  fireEvent.pointerOut(from, { relatedTarget: to })
  fireEvent.pointerOver(to, { relatedTarget: from })
}

async function expectExpanded(button: HTMLElement, isExpanded: boolean): Promise<void> {
  await waitFor(() =>
    isExpanded
      ? expect(getWidth(button)).toBeGreaterThan(100)
      : expect(getWidth(button)).toBeLessThanOrEqual(COLLAPSED_WIDTH)
  )
}

export const Collapsed: Story = {
  play: async ({ args, canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: '需要幫忙嗎？' })
    await expectExpanded(button, false)
    await userEvent.click(button)
    await expect(args.onClick).toHaveBeenCalledOnce()
  }
}

export const Dark: Story = { globals: { theme: 'dark' } }

export const Hovered: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const help = canvas.getByRole('button', { name: '需要幫忙嗎？' })
    const create = canvas.getByRole('button', { name: '新增應徵' })
    const theme = canvas.getByRole('button', { name: '切換主題' })
    movePointer(theme, help)
    await expectExpanded(help, true)

    movePointer(help, create)
    // Outlasts the transition, so that a collapse would show.
    await new Promise((resolve) => setTimeout(resolve, 300))
    await expectExpanded(help, true)

    movePointer(create, theme)
    await expectExpanded(help, false)
    movePointer(theme, help)
    await expectExpanded(help, true)
  }
}

export const Focused: Story = {
  play: async ({ canvasElement }) => {
    const help = within(canvasElement).getByRole('button', { name: '需要幫忙嗎？' })
    await userEvent.tab()
    await userEvent.tab()
    await expect(help).toHaveFocus()
    await expectExpanded(help, true)
  }
}

export const Open: Story = { args: { isOpen: true } }

export const OpenDark: Story = { args: { isOpen: true }, globals: { theme: 'dark' } }

/** Like on the board, whose own toolbar has the button. */
export const WithoutOtherControls: Story = { args: { children: undefined } }
