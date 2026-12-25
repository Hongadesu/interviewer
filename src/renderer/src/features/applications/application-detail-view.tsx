import { CalendarPlusIcon, ExternalLinkIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import type { ApplicationDetail } from '@shared/applications'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ApplicationTimeline } from './application-timeline'
import { ExpandableText } from './expandable-text'
import { OUTCOME_LABELS, STAGE_LABELS, WORK_MODE_LABELS } from './labels'
import { StageDot } from './stage-dot'

export interface ApplicationDetailViewProps {
  application: ApplicationDetail
  now: Date
  guidanceSection?: React.ReactNode
  /** The opened event, shown above the rest of the details. */
  eventSection?: React.ReactNode
  openedEventId?: number
  onEdit: () => void
  onDelete: () => void
  onAddEvent?: () => void
  onOpenEvent?: (id: number) => void
}

export function ApplicationDetailView({
  application,
  now,
  guidanceSection,
  eventSection,
  openedEventId,
  onEdit,
  onDelete,
  onAddEvent,
  onOpenEvent
}: ApplicationDetailViewProps): React.JSX.Element {
  const { company, title, stage, outcome, url, workMode, description, notes } = application
  const facts = [
    { label: '地點', value: application.location },
    { label: '工作形式', value: workMode && WORK_MODE_LABELS[workMode] },
    { label: '薪資', value: application.salary },
    { label: '來源', value: application.source }
  ].filter(({ value }) => value)
  const hasInformation = Boolean(url || description || notes || facts.length)

  return (
    <>
      <SheetHeader className="gap-1 pr-12">
        <SheetTitle className="text-lg wrap-anywhere">{company}</SheetTitle>
        <SheetDescription className="wrap-anywhere">{title}</SheetDescription>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <StageDot stage={stage} />
          {STAGE_LABELS[stage]}
          {outcome && <Badge variant="secondary">{OUTCOME_LABELS[outcome]}</Badge>}
        </div>
        <div className="mt-3 flex gap-2">
          {onAddEvent && (
            <Button variant="outline" size="sm" onClick={onAddEvent}>
              <CalendarPlusIcon />
              新增行程
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={onEdit}>
            <PencilIcon />
            編輯
          </Button>
          <Button variant="ghost" size="sm" onClick={onDelete}>
            <Trash2Icon />
            刪除
          </Button>
        </div>
      </SheetHeader>
      <div className="flex flex-col gap-6 px-4 pb-6">
        {guidanceSection}
        {eventSection}
        {!hasInformation && <p className="text-sm text-muted-foreground">尚未補充職缺資訊</p>}
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-fit items-center gap-1.5 rounded-sm text-sm underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            開啟職缺頁面
            <ExternalLinkIcon aria-hidden className="size-3.5" />
          </a>
        )}
        {facts.length > 0 && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {facts.map(({ label, value }) => (
              <div key={label} className="col-span-2 grid grid-cols-subgrid">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {notes && (
          <DetailSection title="筆記">
            <ExpandableText text={notes} />
          </DetailSection>
        )}
        {description && (
          <DetailSection title="職缺描述">
            <ExpandableText text={description} />
          </DetailSection>
        )}
        <DetailSection title="時間軸">
          <ApplicationTimeline
            stageChanges={application.stageChanges}
            events={application.events}
            now={now}
            openedEventId={openedEventId}
            onOpenEvent={onOpenEvent}
          />
        </DetailSection>
      </div>
    </>
  )
}

function DetailSection({
  title,
  children
}: {
  title: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">{title}</h3>
      {children}
    </section>
  )
}
