import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fireEvent, fn, screen, userEvent, waitFor } from 'storybook/test'
import { buildApplication } from '@/features/applications/story-fixtures'
import { CreateEventDialog } from './create-event-dialog'
import { CALENDAR_EVENTS } from './story-fixtures'

const meta = {
  title: 'Events/CreateEventDialog',
  component: CreateEventDialog,
  args: {
    open: true,
    defaults: { startsAt: new Date(2026, 11, 28, 10) },
    applications: [
      buildApplication({ id: 1, stage: 'interviewing' }),
      buildApplication({ id: 2, company: '海島設計', title: 'UI 工程師' }),
      buildApplication({
        id: 3,
        company: '舊雨科技',
        title: '後端工程師',
        stage: 'closed',
        outcome: 'rejected'
      })
    ],
    events: CALENDAR_EVENTS.map((event) => ({ ...event, applicationId: 1 })),
    onSubmit: fn(),
    onClose: fn()
  }
} satisfies Meta<typeof CreateEventDialog>

export default meta
type Story = StoryObj<typeof meta>

const PRESELECTED = { startsAt: new Date(2026, 11, 28, 10), applicationId: 1 }

async function getPicker(): Promise<HTMLElement> {
  return screen.findByRole('combobox', { name: /^應徵/ })
}

async function submit(): Promise<void> {
  await userEvent.click(screen.getByRole('button', { name: '新增' }))
}

export const Interview: Story = {
  play: async () => {
    const interview = await screen.findByRole('radio', { name: '面試' })
    await waitFor(() => expect(interview).toHaveFocus())
  }
}

export const TypeHelp: Story = {
  play: async ({ args }) => {
    await userEvent.hover(await screen.findByRole('button', { name: '行程類型說明' }))
    await screen.findByRole('dialog', { name: '該選哪一種？' })
    await userEvent.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: '該選哪一種？' })).not.toBeInTheDocument()
    )
    await expect(args.onClose).not.toHaveBeenCalled()
  }
}

export const PreselectedApplication: Story = {
  args: { defaults: PRESELECTED },
  play: async ({ args }) => {
    await expect(await getPicker()).toHaveValue('XX科技 · 前端工程師')
    await expect(screen.getByRole('spinbutton', { name: '輪次' })).toHaveValue(3)
    await submit()
    await expect(args.onSubmit).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        applicationId: 1,
        type: 'interview',
        schedule: expect.objectContaining({
          startsAt: new Date(2026, 11, 28, 10).toISOString(),
          endsAt: new Date(2026, 11, 28, 11).toISOString()
        })
      })
    )
  }
}

export const Assessment: Story = { args: { defaults: { ...PRESELECTED, type: 'assessment' } } }

export const AllDayDeadline: Story = {
  args: { defaults: { ...PRESELECTED, type: 'deadline' } },
  play: async ({ args }) => {
    await expect(await screen.findByRole('checkbox', { name: '全天' })).toBeChecked()
    await submit()
    await expect(args.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        schedule: { isAllDay: true, startsAt: '2026-12-28', endsAt: null, timeZone: null }
      })
    )
  }
}

export const TimedFollowUp: Story = {
  args: { defaults: { ...PRESELECTED, type: 'follow_up' } },
  play: async () => {
    await userEvent.click(await screen.findByRole('checkbox', { name: '全天' }))
    await expect(screen.getByLabelText('時間')).toHaveValue('10:00')
  }
}

export const Conflict: Story = {
  args: { defaults: { ...PRESELECTED, startsAt: new Date(2026, 11, 24, 14, 30) } },
  play: async ({ args }) => {
    await expect(await screen.findByRole('status')).toHaveTextContent('與其他行程時間重疊')
    await expect(screen.getAllByRole('listitem')).toHaveLength(2)
    await submit()
    await expect(args.onSubmit).toHaveBeenCalledOnce()
  }
}

export const EndsNextDay: Story = {
  args: { defaults: PRESELECTED },
  play: async () => {
    await fireEvent.change(await screen.findByLabelText('開始'), { target: { value: '23:30' } })
    await expect(screen.getByLabelText('結束（隔天）')).toHaveValue('00:30')
  }
}

export const SearchApplication: Story = {
  play: async ({ args }) => {
    await userEvent.type(await getPicker(), '海島')
    await expect(await screen.findAllByRole('option')).toHaveLength(2)
    await userEvent.keyboard('{Enter}')
    await expect(await getPicker()).toHaveValue('海島設計 · UI 工程師')
    await submit()
    await expect(args.onSubmit).toHaveBeenCalledWith(expect.objectContaining({ applicationId: 2 }))
  }
}

export const AbandonedSearch: Story = {
  args: { defaults: PRESELECTED },
  play: async () => {
    const picker = await getPicker()
    await userEvent.clear(picker)
    await userEvent.type(picker, '海')
    await userEvent.tab()
    // The text must never disagree with the application that would be saved.
    await waitFor(() => expect(picker).toHaveValue(''))
    await submit()
    await expect(screen.getByRole('alert')).toHaveTextContent('請選擇應徵')
  }
}

export const PartlyEditedSearch: Story = {
  args: { defaults: PRESELECTED },
  play: async () => {
    const picker = await getPicker()
    await userEvent.type(picker, '{Backspace}{Backspace}')
    await userEvent.tab()
    await waitFor(() => expect(picker).toHaveValue('XX科技 · 前端工程師'))
  }
}

export const ApplicationOptions: Story = {
  play: async () => {
    await userEvent.click(await getPicker())
    const options = await screen.findAllByRole('option')
    await expect(options.map((option) => option.textContent)).toEqual([
      'XX科技 · 前端工程師面試階段',
      '海島設計 · UI 工程師已投遞',
      '舊雨科技 · 後端工程師已結束',
      '新增應徵'
    ])
  }
}

export const NewApplication: Story = {
  play: async ({ args }) => {
    await userEvent.type(await getPicker(), '新創公司')
    await userEvent.click(await screen.findByRole('option', { name: '新增應徵「新創公司」' }))
    await expect(await screen.findByRole('textbox', { name: /^公司/ })).toHaveValue('新創公司')
    await waitFor(() => expect(screen.getByRole('textbox', { name: /^職稱/ })).toHaveFocus())
    await userEvent.keyboard('工程師{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        newApplication: { company: '新創公司', title: '工程師', stage: 'interviewing' }
      })
    )
  }
}

export const InvalidFields: Story = {
  play: async ({ args }) => {
    await fireEvent.change(await screen.findByLabelText('日期'), { target: { value: '' } })
    await submit()
    await expect(screen.getAllByRole('alert')).toHaveLength(2)
    await waitFor(async () => expect(await getPicker()).toHaveFocus())
    await expect(args.onSubmit).not.toHaveBeenCalled()
  }
}

export const Saving: Story = {
  args: { defaults: PRESELECTED, isSaving: true },
  play: async ({ args }) => {
    await screen.findByRole('dialog')
    await userEvent.keyboard('{Escape}')
    await expect(args.onClose).not.toHaveBeenCalled()
  }
}

export const SaveFailed: Story = {
  args: { defaults: PRESELECTED, saveError: '無法儲存，請再試一次' },
  play: async () => {
    const title = await screen.findByRole('textbox', { name: '名稱' })
    await userEvent.type(title, '主管面')
    await submit()
    await expect(screen.getByRole('alert')).toHaveTextContent('無法儲存，請再試一次')
    await expect(title).toHaveValue('主管面')
  }
}
