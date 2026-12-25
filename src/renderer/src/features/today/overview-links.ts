import type { OverviewLinks } from './today-overview'

export const PASSED_HASH = '#passed'

export const OVERVIEW_LINKS: OverviewLinks = {
  getStageLink: (stage) => `/board?stage=${stage}`,
  passedLink: { pathname: '/', hash: PASSED_HASH },
  // The month view does not show which day was linked to.
  getDayLink: (date) => `/calendar?date=${date}&view=week`,
  getStatusLink: (status) => `/board?status=${status}`
}
