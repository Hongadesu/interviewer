import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test'
import { EventTypePicker } from './event-type-picker'

const meta = {
  title: 'Events/EventTypePicker',
  component: EventTypePicker,
  args: { value: 'interview', onValueChange: fn() },
  decorators: [
    (Story) => (
      <div className="ml-80 h-96 w-[30rem]">
        <Story />
      </div>
    )
  ],
  render: function ControlledPicker(args) {
    const [value, setValue] = useState(args.value)
    return (
      <EventTypePicker
        value={value}
        onValueChange={(next) => {
          args.onValueChange(next)
          setValue(next)
        }}
      />
    )
  }
} satisfies Meta<typeof EventTypePicker>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('radio', { name: '期限' })
    ).toHaveAccessibleDescription('投遞截止、作業繳交、Offer 回覆')
  }
}

export const ExamplesOnHover: Story = {
  play: async ({ args, canvasElement }) => {
    const option = within(canvasElement).getByText('追蹤')
    await userEvent.hover(option)
    await waitFor(() => expect(getTooltip()).toHaveTextContent('詢問進度、寄感謝信'))
    await expect(args.onValueChange).not.toHaveBeenCalled()
  }
}

export const SelectWithKeyboard: Story = {
  play: async ({ args, canvasElement }) => {
    within(canvasElement).getByRole('radio', { name: '面試' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(args.onValueChange).toHaveBeenCalledWith('assessment')
    await expect(getTooltip()).not.toBeInTheDocument()
  }
}

export const HelpOnHover: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.hover(within(canvasElement).getByRole('button', { name: '行程類型說明' }))
    await expect(await screen.findByRole('dialog', { name: '該選哪一種？' })).toHaveTextContent(
      '通常由對方定下，錯過可能失去機會'
    )
  }
}

export const HelpWithKeyboard: Story = {
  play: async ({ canvasElement }) => {
    const help = within(canvasElement).getByRole('button', { name: '行程類型說明' })
    help.focus()
    await userEvent.keyboard('{Enter}')
    await screen.findByRole('dialog')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(help).toHaveFocus())
  }
}

function getTooltip(): Element | null {
  return document.querySelector('[data-slot="tooltip-content"]')
}
