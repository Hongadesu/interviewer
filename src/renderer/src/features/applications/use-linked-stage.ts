import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { STAGES, type Stage } from '@shared/applications'

const PARAM = 'stage'
const HIGHLIGHT_MS = 2000

/**
 * Points out the column that another page linked to, and moves focus to its heading.
 * The address only applies on arrival, so that returning to the board does not repeat it.
 */
export function useLinkedStage(containerRef: React.RefObject<HTMLElement | null>): Stage | null {
  const [searchParams, setSearchParams] = useSearchParams()
  const [stage, setStage] = useState(
    () => STAGES.find((item) => item === searchParams.get(PARAM)) ?? null
  )
  const hasParam = searchParams.has(PARAM)

  useEffect(() => {
    if (!hasParam) return
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current)
        params.delete(PARAM)
        return params
      },
      { replace: true }
    )
  }, [hasParam, setSearchParams])

  useEffect(() => {
    if (!stage) return
    containerRef.current?.querySelector<HTMLElement>(`[data-stage="${stage}"] h2`)?.focus()
    const timer = setTimeout(() => setStage(null), HIGHLIGHT_MS)
    return () => clearTimeout(timer)
  }, [stage, containerRef])

  return stage
}
