import { useOutletContext } from 'react-router'
import { useGetApplicationsQuery } from '@/app/api'
import { useAppSelector } from '@/app/hooks'
import { LoadError } from '@/components/load-error'
import type { LayoutContext } from '@/components/root-layout'
import { ApplicationsBoard } from '@/features/applications/applications-board'
import { BoardEmptyState } from '@/features/applications/board-empty-state'
import { useOpenedDetail } from '@/features/applications/use-opened-detail'
import { selectOnboarding } from '@/features/onboarding/onboarding-slice'
import { getErrorMessage } from '@/lib/error-message'

export function BoardPage(): React.JSX.Element {
  const { onCreate, onShowGuides } = useOutletContext<LayoutContext>()
  const { data: applications, error, refetch } = useGetApplicationsQuery()
  const { open } = useOpenedDetail()
  // A search could hide the card that a guide points out.
  const { runId } = useAppSelector(selectOnboarding)

  function renderContent(): React.ReactNode {
    if (!applications)
      return (
        error && (
          <LoadError title="無法載入應徵" message={getErrorMessage(error)!} onRetry={refetch} />
        )
      )
    if (applications.length === 0)
      return <BoardEmptyState onCreate={onCreate} onShowGuides={onShowGuides} />
    return (
      <ApplicationsBoard
        applications={applications}
        searchResetKey={runId}
        onOpen={(id) => open(id)}
        onCreate={onCreate}
      />
    )
  }

  return (
    <div className="flex h-full flex-col p-6">
      <h1 className="sr-only">看板</h1>
      <div className="flex min-h-0 flex-1 flex-col">{renderContent()}</div>
    </div>
  )
}
