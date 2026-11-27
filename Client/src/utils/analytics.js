import { portfolioApiUrl } from '../context/PortfolioContext'

const visitorStorageKey = 'portfolio-visitor-id'
const visitorCreatedKey = 'portfolio-visitor-created'
const sessionLastSeenKey = 'portfolio-visit-last-seen'
const trackedEvents = new Map()

function createVisitorId() {
  try {
    let visitorId = window.localStorage.getItem(visitorStorageKey)
    const createdAt = Number(window.localStorage.getItem(visitorCreatedKey))
    if (!visitorId || !createdAt || Date.now() - createdAt > 365 * 24 * 60 * 60 * 1000) {
      visitorId = window.crypto?.randomUUID?.() ||
        `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
      window.localStorage.setItem(visitorStorageKey, visitorId)
      window.localStorage.setItem(visitorCreatedKey, String(Date.now()))
    }
    return visitorId
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  }
}

export function trackPortfolioEvent(event, details = {}) {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin')) return

  if (event === 'page_view') {
    try {
      const lastVisitActivity = Number(window.sessionStorage.getItem(sessionLastSeenKey))
      if (!lastVisitActivity || Date.now() - lastVisitActivity > 30 * 60 * 1000) {
        trackPortfolioEvent('visit', details)
      }
      window.sessionStorage.setItem(sessionLastSeenKey, String(Date.now()))
    } catch {
      trackPortfolioEvent('visit', details)
    }
  }

  const path = details.path || window.location.pathname
  const key = [event, path, details.section || '', details.target || ''].join(':')
  const lastTracked = trackedEvents.get(key) || 0
  if (Date.now() - lastTracked < 15_000) return
  trackedEvents.set(key, Date.now())

  let referrer = ''
  try {
    referrer = document.referrer ? new URL(document.referrer).hostname : ''
  } catch {
    referrer = ''
  }

  fetch(`${portfolioApiUrl.replace(/\/$/, '')}/analytics/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      visitorId: createVisitorId(),
      event,
      path,
      section: details.section,
      target: details.target,
      referrer,
    }),
    keepalive: true,
  }).catch((error) => {
    console.warn('Portfolio analytics event could not be sent:', error.message)
  })
}
