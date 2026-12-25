import { useEffect, useMemo, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { ApplicationSummary } from '@shared/applications'
import type { EventSummary } from '@shared/events'
import type { GuidanceAction } from '@shared/guidance'
import { getToday } from '@shared/today'
import { useOpenedDetail } from '@/features/applications/use-opened-detail'
import { useGuidanceActions } from '@/features/guidance/use-guidance-actions'
import { useNow } from '@/lib/use-now'
import { AgendaList } from './agenda-list'
import { ApplicationList, type ApplicationListProps } from './application-list'
import { OVERVIEW_LINKS, PASSED_HASH } from './overview-links'
import { TodayOverview } from './today-overview'
import { useRowFocus } from './use-row-focus'

export interface TodayContentProps {
  applications: ApplicationSummary[]
  events: EventSummary[]
}

export function TodayContent({ applications, events }: TodayContentProps): React.JSX.Element {
  const now = useNow()
  const today = useMemo(() => getToday(applications, events, now), [applications, events, now])
  const { applicationId, open } = useOpenedDetail()
  const { remember, restore } = useRowFocus()
  const { run, pendingId, dialogs } = useGuidanceActions(restore)
  const agendaRef = useRef<HTMLElement>(null)
  useRevealPassed(agendaRef)

  // The opened row may have been handled in the detail panel.
  const isDetailOpen = applicationId !== null
  useEffect(() => {
    if (!isDetailOpen) return
    return restore
  }, [isDetailOpen, restore])

  const rowProps = {
    now,
    pendingId,
    onOpen: (section: HTMLElement | null, id: number) => {
      remember(section, id)
      open(id)
    },
    onAction: (
      section: HTMLElement | null,
      application: ApplicationSummary,
      action: GuidanceAction
    ) => {
      remember(section, application.id)
      run(application, action)
    }
  }

  return (
    <>
      <TodayOverview today={today} {...OVERVIEW_LINKS} />
      <GuidedList
        title="需要處理"
        items={today.needsAction}
        emptyMessage="目前都處理完了"
        {...rowProps}
      />
      <AgendaList
        ref={agendaRef}
        agenda={today.agenda}
        now={now}
        pendingId={pendingId}
        onOpen={(event) => {
          remember(agendaRef.current, event.id)
          open(event.applicationId, event.id)
        }}
        onAction={({ event, application }, action) => {
          remember(agendaRef.current, event.id)
          run(application, action)
        }}
      />
      <GuidedList
        title="該追蹤"
        items={today.stale}
        emptyMessage="沒有太久沒消息的應徵"
        {...rowProps}
      />
      {dialogs}
    </>
  )
}

interface GuidedListProps extends Omit<ApplicationListProps, 'onOpen' | 'onAction' | 'ref'> {
  onOpen: (section: HTMLElement | null, applicationId: number) => void
  onAction: (
    section: HTMLElement | null,
    application: ApplicationSummary,
    action: GuidanceAction
  ) => void
}

/** Tells which section a row was used in, because the row may leave it. */
function GuidedList({ onOpen, onAction, ...listProps }: GuidedListProps): React.JSX.Element {
  const ref = useRef<HTMLElement>(null)
  return (
    <ApplicationList
      {...listProps}
      ref={ref}
      onOpen={(id) => onOpen(ref.current, id)}
      onAction={(application, action) => onAction(ref.current, application, action)}
    />
  )
}

/** Moves to the passed events when the chart links to them, and only once per click. */
function useRevealPassed(agendaRef: React.RefObject<HTMLElement | null>): void {
  const { hash, search } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (hash !== PASSED_HASH) return
    const section = agendaRef.current
    const heading =
      section?.querySelector<HTMLElement>('[data-group="passed"] h3') ??
      section?.querySelector<HTMLElement>('h2')
    heading?.focus({ preventScroll: true })
    heading?.scrollIntoView({ block: 'start' })
    void navigate({ search }, { replace: true })
  }, [hash, search, navigate, agendaRef])
}
