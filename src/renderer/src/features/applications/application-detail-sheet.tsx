import { Sheet, SheetContent } from '@/components/ui/sheet'

export interface ApplicationDetailSheetProps {
  open: boolean
  onClose: () => void
  children: React.ReactNode
  ref?: React.Ref<HTMLDivElement>
}

export function ApplicationDetailSheet({
  open,
  onClose,
  children,
  ref
}: ApplicationDetailSheetProps): React.JSX.Element {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent ref={ref} className="overflow-y-auto data-[side=right]:sm:max-w-lg">
        {children}
      </SheetContent>
    </Sheet>
  )
}
