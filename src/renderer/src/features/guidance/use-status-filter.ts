import { useSearchParams } from 'react-router'
import { ACTION_STATUSES, type ActionStatus } from '@shared/guidance'

const PARAM = 'status'

/** Keeps the filter in the address so that other pages can link to a status. */
export function useStatusFilter(): [
  status: ActionStatus | null,
  change: (status: ActionStatus | null) => void
] {
  const [searchParams, setSearchParams] = useSearchParams()

  function change(next: ActionStatus | null): void {
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current)
        if (next) params.set(PARAM, next)
        else params.delete(PARAM)
        return params
      },
      { replace: true }
    )
  }

  return [ACTION_STATUSES.find((status) => status === searchParams.get(PARAM)) ?? null, change]
}
