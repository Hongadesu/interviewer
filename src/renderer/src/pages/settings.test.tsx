import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { toast } from 'sonner'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { routes } from '@/app/router'
import { createStore } from '@/app/store'
import { buildEventDetail } from '@/features/events/story-fixtures'
import { createFakeApi } from '@/test/fake-api'

// The real calendar needs a layout engine.
vi.mock('@/features/events/events-calendar', () => ({
  EventsCalendar: ({ events }: { events: { id: number; company: string }[] }) =>
    events.map(({ id, company }) => <p key={id}>{company}</p>)
}))

const user = userEvent.setup()

function renderSettings(path = '/settings'): void {
  window.api = createFakeApi(
    [{ id: 1, company: 'Acme', stage: 'saved' }],
    [
      {
        id: 1,
        company: 'Globex',
        stage: 'offer',
        description: 'Restored job',
        events: [buildEventDetail({ id: 1, company: 'Globex' })]
      },
      { id: 2, company: 'Initech', stage: 'applied' }
    ]
  )
  render(
    <Provider store={createStore()}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
    </Provider>
  )
}

async function click(name: string): Promise<void> {
  await user.click(await screen.findByRole('button', { name }))
}

async function follow(name: string): Promise<void> {
  await user.click(screen.getByRole('link', { name }))
}

afterEach(() => {
  act(() => void toast.dismiss())
})

describe('settings navigation', () => {
  it('should offer settings and about as separate pages', async () => {
    renderSettings('/about')
    expect(screen.getByRole('heading', { name: '關於' })).toBeInTheDocument()
    await follow('設定')
    expect(screen.getByRole('heading', { level: 1, name: '設定' })).toBeInTheDocument()
  })
})

describe('exporting a backup', () => {
  it('should confirm when the backup was saved', async () => {
    renderSettings()
    await click('匯出備份')
    expect(await screen.findByText('已匯出備份')).toBeInTheDocument()
  })

  it('should show no message when the user cancels', async () => {
    renderSettings()
    vi.spyOn(window.api.backup, 'export').mockResolvedValue(false)
    await click('匯出備份')
    await screen.findByRole('button', { name: '匯出備份' })
    expect(screen.queryByText('已匯出備份')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('should show the reason until the next action when saving fails', async () => {
    renderSettings()
    vi.spyOn(window.api.backup, 'export').mockRejectedValue(new Error('磁碟空間不足'))
    await click('匯出備份')
    expect(await screen.findByRole('alert')).toHaveTextContent('磁碟空間不足')

    await click('選擇備份檔')
    await waitFor(() => expect(screen.queryByText('磁碟空間不足')).not.toBeInTheDocument())
  })
})

describe('restoring a backup', () => {
  it('should show the reason and no confirmation when the file cannot be used', async () => {
    renderSettings()
    vi.spyOn(window.api.backup, 'choose').mockRejectedValue(new Error('這不是備份檔'))
    await click('選擇備份檔')
    expect(await screen.findByRole('alert')).toHaveTextContent('這不是備份檔')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('should not ask for confirmation when no file is chosen', async () => {
    renderSettings()
    vi.spyOn(window.api.backup, 'choose').mockResolvedValue(null)
    await click('選擇備份檔')
    await screen.findByRole('button', { name: '選擇備份檔' })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('should keep the data when the confirmation is cancelled', async () => {
    renderSettings()
    const restore = vi.spyOn(window.api.backup, 'restore')
    await click('選擇備份檔')
    await click('取消')
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(restore).not.toHaveBeenCalled()
  })

  it('given pages that showed the old data, when a backup is restored, then every page shows the restored data', async () => {
    renderSettings('/board?application=1')
    await screen.findByRole('dialog')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await follow('行事曆')
    await follow('設定')
    expect(screen.queryByRole('button', { name: '開啟資料夾' })).not.toBeInTheDocument()

    await click('選擇備份檔')
    await click('還原')

    expect(await screen.findByText('已從備份還原')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 1, name: '今天' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus())
    expect((await screen.findAllByText(/Globex/)).length).toBeGreaterThan(0)
    await follow('行事曆')
    expect(await screen.findByText('Globex')).toBeInTheDocument()
    await follow('看板')
    expect(await screen.findByText('Initech')).toBeInTheDocument()
    expect(screen.queryByText('Acme')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^Globex(?! 的操作)/ }))
    expect(await screen.findByText('Restored job')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await follow('設定')
    expect(await screen.findByRole('button', { name: '開啟資料夾' })).toBeInTheDocument()
  })

  it('should dismiss earlier undo offers when a backup is restored', async () => {
    renderSettings()
    act(() => void toast('Moved', { duration: Infinity }))
    expect(await screen.findByText('Moved')).toBeInTheDocument()
    await click('選擇備份檔')
    await click('還原')
    await screen.findByText('已從備份還原')
    await waitFor(() => expect(screen.queryByText('Moved')).not.toBeInTheDocument())
  })

  it('given a failed restore, when it is tried again, then the error disappears and the data is restored', async () => {
    renderSettings()
    vi.spyOn(window.api.backup, 'restore').mockRejectedValueOnce(new Error('無法備份目前的資料'))
    await click('選擇備份檔')
    await click('還原')
    expect(await screen.findByText('無法備份目前的資料')).toBeInTheDocument()
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()

    await click('還原')
    expect(await screen.findByText('已從備份還原')).toBeInTheDocument()
  })
})
