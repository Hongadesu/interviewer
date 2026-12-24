import { useSearchParams } from 'react-router'

const PARAM = 'application'

export function useOpenedApplication(): [id: number | null, open: (id: number | null) => void] {
  const [searchParams, setSearchParams] = useSearchParams()
  const id = Number(searchParams.get(PARAM))

  function open(next: number | null): void {
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current)
        if (next === null) params.delete(PARAM)
        else params.set(PARAM, String(next))
        return params
      },
      // Keeps the back button from closing the panel without asking about unsaved changes.
      { replace: true }
    )
  }

  return [Number.isSafeInteger(id) && id > 0 ? id : null, open]
}
