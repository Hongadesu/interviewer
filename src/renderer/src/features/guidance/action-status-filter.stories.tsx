import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { ActionStatusFilter } from './action-status-filter'

const meta = {
  title: 'Guidance/ActionStatusFilter',
  component: ActionStatusFilter,
  args: {
    value: null,
    counts: { needs_action: 2, deciding: 5, scheduled: 3, stale: 0, waiting: 8 },
    onValueChange: fn()
  },
  render: function ControlledFilter(args) {
    const [value, setValue] = useState(args.value)
    return (
      <div className="bg-background p-3">
        <ActionStatusFilter
          {...args}
          value={value}
          onValueChange={(next) => {
            args.onValueChange(next)
            setValue(next)
          }}
        />
      </div>
    )
  }
} satisfies Meta<typeof ActionStatusFilter>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Selected: Story = { args: { value: 'needs_action' } }

export const Dark: Story = { args: { value: 'needs_action' }, globals: { theme: 'dark' } }

export const SelectWithKeyboard: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    const needsAction = canvas.getByRole('button', { name: '需要處理 2' })
    await expect(needsAction).toHaveAttribute('aria-pressed', 'true')

    await userEvent.tab()
    await userEvent.keyboard(' ')
    await expect(needsAction).toHaveAttribute('aria-pressed', 'false')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('deciding')

    await userEvent.keyboard(' ')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(null)
  }
}
