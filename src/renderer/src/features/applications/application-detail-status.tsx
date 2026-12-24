import { Button } from '@/components/ui/button'
import { SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'

export function ApplicationDetailLoading(): React.JSX.Element {
  return (
    <>
      <SheetHeader>
        <SheetTitle className="sr-only">應徵詳情</SheetTitle>
        <p role="status" className="sr-only">
          載入中
        </p>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="mt-1 h-5 w-28" />
      </SheetHeader>
      <div className="flex flex-col gap-3 px-4">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-24 w-full" />
      </div>
    </>
  )
}

export interface ApplicationDetailErrorProps {
  message: string
  onRetry: () => void
}

export function ApplicationDetailError({
  message,
  onRetry
}: ApplicationDetailErrorProps): React.JSX.Element {
  return (
    <SheetHeader role="alert" className="items-start gap-2">
      <SheetTitle>無法載入應徵</SheetTitle>
      <SheetDescription>{message}</SheetDescription>
      <Button variant="outline" className="mt-2" onClick={onRetry}>
        重試
      </Button>
    </SheetHeader>
  )
}
