import { useOutletContext } from 'react-router'
import { useGetApplicationsQuery, useGetEventsQuery } from '@/app/api'
import { LoadError } from '@/components/load-error'
import type { LayoutContext } from '@/components/root-layout'
import { BoardEmptyState } from '@/features/applications/board-empty-state'
import { OVERVIEW_LINKS } from '@/features/today/overview-links'
import { TodayContent } from '@/features/today/today-content'
import { TodayOverview } from '@/features/today/today-overview'
import { getErrorMessage } from '@/lib/error-message'

export function TodayPage(): React.JSX.Element {
  const { onCreate, onShowGuides } = useOutletContext<LayoutContext>()
  const applications = useGetApplicationsQuery()
  const events = useGetEventsQuery()

  function renderContent(): React.ReactNode {
    if (!applications.data && applications.error)
      return (
        <LoadError
          title="無法載入應徵"
          message={getErrorMessage(applications.error)!}
          onRetry={applications.refetch}
        />
      )
    if (applications.data?.length === 0)
      return <BoardEmptyState onCreate={onCreate} onShowGuides={onShowGuides} />
    // Without the events, the numbers would be misleading.
    if (!events.data && events.error)
      return (
        <LoadError
          title="無法載入行程"
          message={getErrorMessage(events.error)!}
          onRetry={events.refetch}
        />
      )
    if (!applications.data || !events.data) return <TodayOverview {...OVERVIEW_LINKS} />
    return <TodayContent applications={applications.data} events={events.data} />
  }

  return (
    <div className="flex min-h-full flex-col gap-4 p-6">
      <h1 className="sr-only">今天</h1>
      {renderContent()}
    </div>
  )
}
