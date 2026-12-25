import { PlusIcon, SearchIcon } from 'lucide-react'
import type { ActionStatus } from '@shared/guidance'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ActionStatusFilter } from '@/features/guidance/action-status-filter'

export interface BoardToolbarProps {
  keyword: string
  matchCount: number
  status?: ActionStatus | null
  /** Omit to hide the status filter, for example until the events are loaded. */
  statusCounts?: Record<ActionStatus, number>
  onKeywordChange: (keyword: string) => void
  onStatusChange?: (status: ActionStatus | null) => void
  onCreate: () => void
}

export function BoardToolbar({
  keyword,
  matchCount,
  status = null,
  statusCounts,
  onKeywordChange,
  onStatusChange = () => undefined,
  onCreate
}: BoardToolbarProps): React.JSX.Element {
  const isFiltering = keyword.trim() !== '' || status !== null

  function clear(): void {
    onKeywordChange('')
    if (status !== null) onStatusChange(null)
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <search className="relative w-64">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="搜尋公司或職稱"
          placeholder="搜尋公司或職稱"
          className="pl-8"
          value={keyword}
          onChange={(event) => onKeywordChange(event.target.value)}
        />
      </search>
      <p role="status" className="text-sm text-muted-foreground">
        {isFiltering && (matchCount > 0 ? `符合 ${matchCount} 筆` : '沒有符合的應徵')}
      </p>
      {isFiltering && (
        <Button variant="ghost" size="sm" onClick={clear}>
          {status === null ? '清除搜尋' : '清除篩選'}
        </Button>
      )}
      <Button className="ml-auto" onClick={onCreate}>
        <PlusIcon />
        新增應徵
      </Button>
      {statusCounts && (
        // A row of its own keeps the controls in place while filtering.
        <div className="basis-full">
          <ActionStatusFilter value={status} counts={statusCounts} onValueChange={onStatusChange} />
        </div>
      )}
    </div>
  )
}
