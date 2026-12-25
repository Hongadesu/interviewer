import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, waitFor } from 'storybook/test'
import { RestoreBackupDialog } from './restore-backup-dialog'

const EXPORTED_AT = new Date(2026, 11, 24, 21, 30).toISOString()

const meta = {
  title: 'Settings/RestoreBackupDialog',
  component: RestoreBackupDialog,
  args: {
    open: true,
    preview: {
      exportedAt: EXPORTED_AT,
      backup: { applications: 24, events: 41 },
      current: { applications: 23, events: 38 }
    },
    onConfirm: fn(),
    onClose: fn()
  }
} satisfies Meta<typeof RestoreBackupDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args }) => {
    await screen.findByRole('alertdialog')
    await waitFor(() => expect(screen.getByText('2026年12月24日（週四）21:30')).toBeVisible())
    await expect(screen.queryByText(/備份檔比目前少/)).not.toBeInTheDocument()

    screen.getByRole('button', { name: '還原' }).focus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onConfirm).toHaveBeenCalledOnce()
    await expect(args.onClose).not.toHaveBeenCalled()
  }
}

export const Dark: Story = { globals: { theme: 'dark' } }

export const FewerThanCurrent: Story = {
  args: {
    preview: {
      exportedAt: new Date(2026, 9, 2, 9, 5).toISOString(),
      backup: { applications: 6, events: 4 },
      current: { applications: 48, events: 120 }
    }
  },
  play: async ({ args }) => {
    await expect(
      await screen.findByText('備份檔比目前少 42 筆應徵、116 筆行程。')
    ).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await expect(args.onClose).toHaveBeenCalledOnce()
    await expect(args.onConfirm).not.toHaveBeenCalled()
  }
}

export const FewerThanCurrentDark: Story = {
  args: FewerThanCurrent.args,
  globals: { theme: 'dark' }
}

export const EmptyBackup: Story = {
  args: {
    preview: {
      exportedAt: EXPORTED_AT,
      backup: { applications: 0, events: 0 },
      current: { applications: 23, events: 38 }
    }
  }
}

export const NoCurrentData: Story = {
  args: {
    preview: {
      exportedAt: EXPORTED_AT,
      backup: { applications: 24, events: 41 },
      current: { applications: 0, events: 0 }
    }
  }
}

export const Restoring: Story = {
  args: { isRestoring: true },
  play: async ({ args }) => {
    await screen.findByRole('alertdialog')
    await userEvent.keyboard('{Escape}')
    await expect(args.onClose).not.toHaveBeenCalled()
  }
}

export const Failed: Story = {
  args: { error: '無法備份目前的資料，因此沒有還原（無法寫入檔案：磁碟空間不足）' }
}
