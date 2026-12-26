import { useRef, useState } from 'react'
import { useGetApplicationsQuery } from '@/app/api'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { getErrorMessage } from '@/lib/error-message'
import { ActiveGuide } from './active-guide'
import { GuideDialog } from './guide-dialog'
import { canStart, GUIDE_IDS, type GuideId } from './guides'
import { guideSelected, selectOnboarding } from './onboarding-slice'

export interface OnboardingProps {
  isDialogOpen: boolean
  onDialogClose: () => void
}

export function Onboarding({ isDialogOpen, onDialogClose }: OnboardingProps): React.JSX.Element {
  const dispatch = useAppDispatch()
  const { active, next, applicationId, runId } = useAppSelector(selectOnboarding)
  const { data: applications, refetch } = useGetApplicationsQuery()
  const [chosen, setChosen] = useState<GuideId | null>(null)
  const [isChecking, setIsChecking] = useState(false)
  const [error, setError] = useState<string>()
  const [returnsFocus, setReturnsFocus] = useState(true)
  const latestCheck = useRef(0)

  function close(): void {
    // Ignores a check that is still running.
    latestCheck.current += 1
    setIsChecking(false)
    setError(undefined)
    onDialogClose()
  }

  async function choose(id: GuideId): Promise<void> {
    const check = ++latestCheck.current
    setChosen(id)
    setIsChecking(true)
    setError(undefined)
    const result = await refetch()
    if (check !== latestCheck.current) return

    if (result.error || !result.data) {
      setIsChecking(false)
      setError(getErrorMessage(result.error))
      return
    }
    dispatch(guideSelected({ id, applications: result.data }))
    setReturnsFocus(false)
    close()
  }

  return (
    <>
      <GuideDialog
        open={isDialogOpen}
        unavailable={applications && GUIDE_IDS.filter((id) => !canStart(id, applications))}
        isChecking={isChecking}
        error={error}
        returnsFocus={returnsFocus}
        onSelect={choose}
        onRetry={() => chosen && void choose(chosen)}
        onClose={() => {
          setReturnsFocus(true)
          close()
        }}
      />
      {active && (
        <ActiveGuide
          key={runId}
          id={active}
          hasNext={next !== null}
          applicationId={applicationId}
        />
      )}
    </>
  )
}
