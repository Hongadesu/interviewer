import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { BoardToolbar } from './board-toolbar'

const meta = {
  title: 'Applications/BoardToolbar',
  component: BoardToolbar,
  args: {
    keyword: '',
    matchCount: 12,
    onKeywordChange: fn(),
    onStatusChange: fn(),
    onCreate: fn()
  },
  render: function ControlledToolbar(args) {
    const [keyword, setKeyword] = useState(args.keyword)
    const [status, setStatus] = useState(args.status)
    return (
      <BoardToolbar
        {...args}
        keyword={keyword}
        onKeywordChange={(next) => {
          args.onKeywordChange(next)
          setKeyword(next)
        }}
        status={status}
        onStatusChange={(next) => {
          args.onStatusChange?.(next)
          setStatus(next)
        }}
      />
    )
  }
} satisfies Meta<typeof BoardToolbar>

export default meta

const statusCounts = { needs_action: 2, deciding: 5, scheduled: 3, stale: 0, waiting: 8 }
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '新增應徵' }))
    await expect(args.onCreate).toHaveBeenCalledOnce()
  }
}

export const Filtering: Story = { args: { keyword: '工程師', matchCount: 3 } }

export const NoMatches: Story = { args: { keyword: '不存在的公司', matchCount: 0 } }

export const ClearSearch: Story = {
  args: { matchCount: 1 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const search = canvas.getByRole('searchbox', { name: '搜尋公司或職稱' })
    await userEvent.type(search, 'XX')
    await expect(canvas.getByRole('status')).toHaveTextContent('符合 1 筆')

    await userEvent.click(canvas.getByRole('button', { name: '清除搜尋' }))
    await expect(search).toHaveValue('')
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement()
  }
}

export const WithStatusFilter: Story = { args: { statusCounts } }

export const FilteringByStatus: Story = {
  args: { statusCounts, status: 'needs_action', keyword: '工程師', matchCount: 2 }
}

export const ClearFilters: Story = {
  args: { statusCounts, status: 'needs_action', keyword: '工程師', matchCount: 2 },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('status')).toHaveTextContent('符合 2 筆')
    await userEvent.click(canvas.getByRole('button', { name: '清除篩選' }))
    await expect(args.onKeywordChange).toHaveBeenLastCalledWith('')
    await expect(args.onStatusChange).toHaveBeenLastCalledWith(null)
  }
}

export const NoStatusMatches: Story = {
  args: { statusCounts, status: 'stale', matchCount: 0 },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status')).toHaveTextContent('沒有符合的應徵')
  }
}
