import { BriefcaseBusinessIcon, PlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty'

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
        <EmptyTitle>從第一個職缺開始</EmptyTitle>
        <EmptyDescription>
          記錄每個應徵走到哪一步，安排面試與期限，每天打開就知道該做什麼。資料只存在這台電腦。
        </EmptyDescription>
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
