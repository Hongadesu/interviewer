import { useOutletContext } from 'react-router'
import { useGetApplicationsQuery } from '@/app/api'
import type { LayoutContext } from '@/components/root-layout'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle
} from '@/components/ui/empty'
import { ApplicationsBoard } from '@/features/applications/applications-board'
import { BoardEmptyState } from '@/features/applications/board-empty-state'
import { useOpenedDetail } from '@/features/applications/use-opened-detail'
import { getErrorMessage } from '@/lib/error-message'

export function BoardPage(): React.JSX.Element {
  const { onCreate } = useOutletContext<LayoutContext>()
  const { data: applications, error, refetch } = useGetApplicationsQuery()
  const { open } = useOpenedDetail()

  function renderContent(): React.ReactNode {
    if (!applications)
      return error && <LoadError message={getErrorMessage(error)!} onRetry={refetch} />
    if (applications.length === 0) return <BoardEmptyState onCreate={onCreate} />
    return (
      <ApplicationsBoard
        applications={applications}
        onOpen={(id) => open(id)}
        onCreate={onCreate}
      />
    )
  }

  return (
    <div className="flex h-full flex-col p-6">
      <h1 className="sr-only">看板</h1>
      <div className="min-h-0 flex-1">{renderContent()}</div>
    </div>
  )
}

function LoadError({
  message,
  onRetry
}: {
  message: string
  onRetry: () => void
}): React.JSX.Element {
  return (
    <Empty role="alert">
      <EmptyHeader>
        <EmptyTitle>無法載入應徵</EmptyTitle>
        <EmptyDescription>{message}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" onClick={onRetry}>
          重試
        </Button>
      </EmptyContent>
    </Empty>
  )
}
