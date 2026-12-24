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
}

export function BoardEmptyState({ onCreate }: BoardEmptyStateProps): React.JSX.Element {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <BriefcaseBusinessIcon />
        </EmptyMedia>
        <EmptyTitle>從第一個職缺開始</EmptyTitle>
        <EmptyDescription>求職，從記錄開始...</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={onCreate}>
          <PlusIcon />
          新增應徵
        </Button>
      </EmptyContent>
    </Empty>
  )
}
