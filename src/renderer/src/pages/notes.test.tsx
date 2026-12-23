import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStore } from '@/app/store'
import type { Note } from '@shared/ipc'
import { NotesPage } from './notes'

let notes: Note[]

beforeEach(() => {
  notes = []
  window.api = {
    notes: {
      list: vi.fn(async () => [...notes]),
      create: vi.fn(async (input) => {
        const note = { id: notes.length + 1, createdAt: '2026-01-01T00:00:00.000Z', ...input }
        notes.push(note)
        return note
      }),
      remove: vi.fn(async (id) => {
        notes = notes.filter((note) => note.id !== id)
      })
    }
  }
})

function renderPage(): void {
  render(
    <Provider store={createStore()}>
      <NotesPage />
    </Provider>
  )
}

it('新增與刪除後會重新取得列表', async () => {
  const user = userEvent.setup()
  renderPage()
  expect(await screen.findByText('尚無筆記')).toBeInTheDocument()

  await user.type(screen.getByLabelText('標題'), '測試筆記')
  await user.click(screen.getByRole('button', { name: '新增' }))
  expect(await screen.findByText('測試筆記')).toBeInTheDocument()
  expect(screen.getByLabelText('標題')).toHaveValue('')

  await user.click(screen.getByRole('button', { name: '刪除 測試筆記' }))
  expect(await screen.findByText('尚無筆記')).toBeInTheDocument()
})

it('讀取失敗時顯示錯誤', async () => {
  vi.mocked(window.api.notes.list).mockRejectedValue(new Error('資料庫錯誤'))
  renderPage()
  expect(await screen.findByRole('alert')).toHaveTextContent('資料庫錯誤')
})
