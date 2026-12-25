import type { Meta, StoryObj } from '@storybook/react-vite'
import { STAGES } from '@shared/applications'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { showMoveToast } from './show-move-toast'

const meta = {
  title: 'Applications/MoveToast',
  args: { applicationId: 1, company: 'XX科技', stage: 'interviewing', onUndo: fn() },
  argTypes: { stage: { control: 'select', options: STAGES } },
  render: (args) => (
    <div className="h-40">
      <Button variant="outline" onClick={() => showMoveToast(args)}>
        移動應徵
      </Button>
      <Toaster />
    </div>
  )
} satisfies Meta<Parameters<typeof showMoveToast>[0]>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '移動應徵' }))
    await expect(await screen.findByText('XX科技 已移到「面試階段」')).toBeInTheDocument()
  }
}

export const Undo: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '移動應徵' }))
    await userEvent.click(await screen.findByRole('button', { name: '復原' }))
    await expect(args.onUndo).toHaveBeenCalledOnce()
  }
}
