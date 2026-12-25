import { useSearchParams } from 'react-router'

const APPLICATION_PARAM = 'application'
const EVENT_PARAM = 'event'

export interface OpenedDetail {
  applicationId: number | null
  /** The event expanded at the top of the detail panel. */
  eventId: number | null
  open: (applicationId: number, eventId?: number) => void
  close: () => void
}

export function useOpenedDetail(): OpenedDetail {
  const [searchParams, setSearchParams] = useSearchParams()

  function show(applicationId?: number, eventId?: number): void {
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current)
        setParam(params, APPLICATION_PARAM, applicationId)
        setParam(params, EVENT_PARAM, eventId)
        return params
      },
      // Keeps the back button from closing the panel without asking about unsaved changes.
      { replace: true }
    )
  }

  return {
    applicationId: parseId(searchParams.get(APPLICATION_PARAM)),
    eventId: parseId(searchParams.get(EVENT_PARAM)),
    open: show,
    close: () => show()
  }
}

function setParam(params: URLSearchParams, name: string, id: number | undefined): void {
  if (id === undefined) params.delete(name)
  else params.set(name, String(id))
}

function parseId(value: string | null): number | null {
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}
