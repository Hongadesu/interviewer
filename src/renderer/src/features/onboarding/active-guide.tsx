import { useCallback, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useGetApplicationsQuery } from '@/app/api'
import { useAppDispatch } from '@/app/hooks'
import { GuideHint, type GuideHintProps } from './guide-hint'
import type { GuideId } from './guides'
import { guideStopped } from './onboarding-slice'
import { useGuideTarget } from './use-guide-target'

const PATHS: Record<GuideId, string> = { record: '/', progress: '/board', schedule: '/calendar' }

const HINTS: Record<GuideId, Pick<GuideHintProps, 'text' | 'side'>> = {
  record: { text: '從這裡新增應徵，只需要公司和職稱，其他之後再補。' },
  progress: {
    text: '應徵有進展時，拖曳這張卡片，或從「⋯」選單移到目前的階段。',
    side: 'right'
  },
  schedule: { text: '從這裡新增面試，選好應徵和時間就可以儲存。' }
}
const RECORD_FIRST_TEXT = '先新增一個進行中的應徵，存好後會接著帶你完成剛才選的項目。'

export interface ActiveGuideProps {
  id: GuideId
  /** Whether another guide follows after recording an application. */
  hasNext: boolean
  applicationId: number | null
}

/** Leads to the page of a guide and points out what to use there. Mount it anew for every run. */
export function ActiveGuide({ id, hasNext, applicationId }: ActiveGuideProps): React.JSX.Element {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const { data: applications } = useGetApplicationsQuery()
  const path = PATHS[id]
  const isOnPage = pathname === path
  const { element, isCovered } = useGuideTarget(
    isOnPage && applications ? getSelector(id, applications.length > 0, applicationId) : null
  )
  const stop = useCallback(() => void dispatch(guideStopped()), [dispatch])

  const hasNavigated = useRef(false)
  useEffect(() => {
    if (hasNavigated.current) return
    hasNavigated.current = true
    // The address of the board holds the filter, which could hide the card.
    const isFiltered = id === 'progress' && search !== ''
    if (!isOnPage || isFiltered) void navigate(path)
  }, [id, isOnPage, navigate, path, search])

  // Until the page and the target have appeared once, they may still be loading.
  const hasArrived = useRef(false)
  const hasFoundTarget = useRef(false)
  useEffect(() => {
    if ((hasArrived.current && !isOnPage) || (hasFoundTarget.current && !element)) stop()
    hasArrived.current ||= isOnPage
    hasFoundTarget.current ||= element !== null
  }, [isOnPage, element, stop])

  return (
    <GuideHint
      {...HINTS[id]}
      {...(hasNext && { text: RECORD_FIRST_TEXT })}
      target={element}
      isHidden={isCovered}
      onClose={stop}
    />
  )
}

function getSelector(id: GuideId, hasApplications: boolean, applicationId: number | null): string {
  if (id === 'progress') return `[data-application-id="${applicationId}"]`
  if (id === 'schedule') return '[data-onboarding="create-event"]'
  return `[data-onboarding="${hasApplications ? 'create-application' : 'first-application'}"]`
}
