import { useId } from 'react'
import type { Today } from '@shared/today'
import { Card, CardAction, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AgendaChart, type AgendaChartProps } from './agenda-chart'
import { StageChart, type StageChartProps } from './stage-chart'
import { StatusChart, type StatusChartProps } from './status-chart'

export type OverviewLinks = Pick<StageChartProps, 'getStageLink'> &
  Pick<AgendaChartProps, 'passedLink' | 'getDayLink'> &
  Pick<StatusChartProps, 'getStatusLink'>

export interface TodayOverviewProps extends OverviewLinks {
  /** Omit while loading. */
  today?: Pick<Today, 'stageCounts' | 'statusCounts' | 'agenda'>
}

export function TodayOverview({
  today,
  getStageLink,
  passedLink,
  getDayLink,
  getStatusLink
}: TodayOverviewProps): React.JSX.Element {
  return (
    <div aria-busy={!today} className="grid grid-cols-[1fr_1.7fr_1fr] gap-4">
      <ChartCard title="走到哪一步" unit="應徵數">
        {today && <StageChart counts={today.stageCounts} getStageLink={getStageLink} />}
      </ChartCard>
      <ChartCard title="什麼時候" unit="行程數">
        {today && (
          <AgendaChart agenda={today.agenda} passedLink={passedLink} getDayLink={getDayLink} />
        )}
      </ChartCard>
      <ChartCard title="球在誰手上" unit="應徵數">
        {today && <StatusChart counts={today.statusCounts} getStatusLink={getStatusLink} />}
      </ChartCard>
    </div>
  )
}

interface ChartCardProps {
  title: string
  unit: string
  children?: React.ReactNode
}

function ChartCard({ title, unit, children }: ChartCardProps): React.JSX.Element {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className="min-w-0">
      <Card size="sm" className="h-full">
        <CardHeader>
          <h2 id={headingId} className="font-medium">
            {title}
          </h2>
          <CardAction className="text-xs text-muted-foreground">{unit}</CardAction>
        </CardHeader>
        <CardContent>
          {children || (
            <>
              <span className="sr-only">載入中</span>
              <Skeleton className="h-44" />
            </>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
