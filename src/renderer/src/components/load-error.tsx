import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle
} from '@/components/ui/empty'

export interface LoadErrorProps {
  title: string
  message: string
  onRetry: () => void
}

export function LoadError({ title, message, onRetry }: LoadErrorProps): React.JSX.Element {
  return (
    <Empty role="alert">
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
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
