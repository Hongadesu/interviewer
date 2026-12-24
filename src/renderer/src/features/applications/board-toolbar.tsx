import { PlusIcon, SearchIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export interface BoardToolbarProps {
  keyword: string
  matchCount: number
  onKeywordChange: (keyword: string) => void
  onCreate: () => void
}

export function BoardToolbar({
  keyword,
  matchCount,
  onKeywordChange,
  onCreate
}: BoardToolbarProps): React.JSX.Element {
  const isFiltering = keyword.trim() !== ''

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
        <Button variant="ghost" size="sm" onClick={() => onKeywordChange('')}>
          清除搜尋
        </Button>
      )}
      <Button className="ml-auto" onClick={onCreate}>
        <PlusIcon />
        新增應徵
      </Button>
    </div>
  )
}
