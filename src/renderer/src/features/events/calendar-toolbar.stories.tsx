import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import { EVENT_TYPES } from '@shared/events'
import { CalendarToolbar } from './calendar-toolbar'
import { STORY_TODAY } from './story-fixtures'

const meta = {
  title: 'Events/CalendarToolbar',
  component: CalendarToolbar,
  args: {
    view: 'month',
    date: STORY_TODAY,
    today: STORY_TODAY,
    visibleTypes: [...EVENT_TYPES],
    onViewChange: fn(),
    onDateChange: fn(),
    onVisibleTypesChange: fn(),
    onCreate: fn(),
    exportCount: 8,
    onExport: fn()
  },
  render: function ControlledToolbar(args) {
    const [view, setView] = useState(args.view)
    const [date, setDate] = useState(args.date)
    const [visibleTypes, setVisibleTypes] = useState(args.visibleTypes)
    return (
      <CalendarToolbar
        {...args}
        view={view}
        date={date}
        visibleTypes={visibleTypes}
        onViewChange={(next) => {
          args.onViewChange(next)
          setView(next)
        }}
        onDateChange={(next) => {
          args.onDateChange(next)
          setDate(next)
        }}
        onVisibleTypesChange={(next) => {
          args.onVisibleTypesChange(next)
          setVisibleTypes(next)
        }}
      />
    )
  }
} satisfies Meta<typeof CalendarToolbar>

export default meta
type Story = StoryObj<typeof meta>

export const Month: Story = {}

export const Week: Story = { args: { view: 'week' } }

export const Filtered: Story = { args: { visibleTypes: ['interview'] } }

export const Dark: Story = { globals: { theme: 'dark' } }

export const MinimumWindowWidth: Story = {
  decorators: [
    (Story) => (
      <div className="w-[1032px]">
        <Story />
      </div>
    )
  ]
}

export const Export: Story = {
  play: async ({ args, canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: /^匯出（8 個/ })
    await userEvent.hover(button)
    await expect(await screen.findByText('8 個即將到來的行程，依顯示的類型')).toBeInTheDocument()
    button.focus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onExport).toHaveBeenCalledOnce()
  }
}

export const NothingToExport: Story = {
  args: { exportCount: 0, visibleTypes: ['assessment'] },
  play: async ({ args, canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: /沒有即將到來的行程/ })
    button.focus()
    await expect(button).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onExport).not.toHaveBeenCalled()
  }
}

export const Exporting: Story = { args: { isExporting: true } }

export const Navigation: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: '下個月' }))
    await expect(canvas.getByRole('heading')).toHaveTextContent('2027年1月')

    await userEvent.click(canvas.getByRole('button', { name: '週' }))
    await userEvent.click(canvas.getByRole('button', { name: '上一週' }))
    await expect(canvas.getByRole('heading')).toHaveTextContent('2026年12月21日–27日')

    await userEvent.click(canvas.getByRole('button', { name: '下一週' }))
    await userEvent.click(canvas.getByRole('button', { name: '今天' }))
    await expect(canvas.getByRole('heading')).toHaveTextContent('2026年12月21日–27日')
  }
}

export const KeyboardFilter: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const deadline = canvas.getByRole('button', { name: '期限' })
    deadline.focus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onVisibleTypesChange).toHaveBeenLastCalledWith([
      'interview',
      'assessment',
      'follow_up'
    ])
    await expect(deadline).toHaveAttribute('aria-pressed', 'false')

    await userEvent.keyboard(' ')
    await expect(args.onVisibleTypesChange).toHaveBeenLastCalledWith([...EVENT_TYPES])

    await userEvent.click(canvas.getByRole('button', { name: '新增行程' }))
    await expect(args.onCreate).toHaveBeenCalledOnce()
  }
}
