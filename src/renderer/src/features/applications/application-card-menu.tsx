import {
  ArrowDownIcon,
  ArrowUpIcon,
  CalendarPlusIcon,
  EllipsisIcon,
  Trash2Icon
} from 'lucide-react'
import { STAGES, type Stage } from '@shared/applications'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { STAGE_LABELS } from './labels'
import { StageDot } from './stage-dot'

export interface ApplicationCardMenuProps {
  company: string
  stage: Stage
  onMoveToStage: (stage: Stage) => void
  onDelete: () => void
  onAddEvent?: () => void
  /** Omit to disable moving up, for example at the top or while filtering. */
  onMoveUp?: () => void
  /** Omit to disable moving down, for example at the bottom or while filtering. */
  onMoveDown?: () => void
}

export function ApplicationCardMenu({
  company,
  stage,
  onMoveToStage,
  onDelete,
  onAddEvent,
  onMoveUp,
  onMoveDown
}: ApplicationCardMenuProps): React.JSX.Element {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label={`${company} 的操作`} />}
      >
        <EllipsisIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        {onAddEvent && (
          <>
            <DropdownMenuItem onClick={onAddEvent}>
              <CalendarPlusIcon />
              新增行程
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuGroup>
          <DropdownMenuLabel>移到</DropdownMenuLabel>
          {STAGES.filter((target) => target !== stage).map((target) => (
            <DropdownMenuItem key={target} onClick={() => onMoveToStage(target)}>
              <StageDot stage={target} className="mx-1" />
              {STAGE_LABELS[target]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={!onMoveUp} onClick={onMoveUp}>
          <ArrowUpIcon />
          上移
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!onMoveDown} onClick={onMoveDown}>
          <ArrowDownIcon />
          下移
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          <Trash2Icon />
          刪除
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
