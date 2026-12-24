import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { BoardToolbar } from './board-toolbar'

const meta = {
  title: 'Applications/BoardToolbar',
  component: BoardToolbar,
  args: { keyword: '', matchCount: 12, onKeywordChange: fn(), onCreate: fn() },
  render: function ControlledToolbar(args) {
    const [keyword, setKeyword] = useState(args.keyword)
    return (
      <BoardToolbar
        {...args}
        keyword={keyword}
        onKeywordChange={(next) => {
          args.onKeywordChange(next)
          setKeyword(next)
        }}
      />
    )
  }
} satisfies Meta<typeof BoardToolbar>

export default meta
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
    await userEvent.type(search, '晨星')
    await expect(canvas.getByRole('status')).toHaveTextContent('符合 1 筆')

    await userEvent.click(canvas.getByRole('button', { name: '清除搜尋' }))
    await expect(search).toHaveValue('')
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement()
  }
}
