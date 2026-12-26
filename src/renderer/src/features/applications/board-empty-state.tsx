import { BriefcaseBusinessIcon, PlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'

export interface BoardEmptyStateProps {
  onCreate: () => void
  onShowGuides: () => void
}

export function BoardEmptyState({
  onCreate,
  onShowGuides
}: BoardEmptyStateProps): React.JSX.Element {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <BriefcaseBusinessIcon />
        </EmptyMedia>
        <EmptyTitle>求職，從記錄開始</EmptyTitle>
      </EmptyHeader>
      <EmptyContent className="flex-row justify-center">
        <Button data-onboarding="first-application" onClick={onCreate}>
          <PlusIcon />
          新增應徵
        </Button>
        <Button variant="outline" onClick={onShowGuides}>
          看看怎麼使用
        </Button>
      </EmptyContent>
    </Empty>
  )
}
