import AnalyticsEvent from '../models/AnalyticsEvent.js'

const allowedEvents = new Set([
  'visit',
  'page_view',
  'section_view',
  'project_view',
  'resume_download',
  'contact_submission',
  'external_click',
])

function getDateRange(query = {}) {
  const now = new Date()
  const range = query.range || '30d'
  let end = new Date(now)
  let start

  if (range === 'custom') {
    start = new Date(query.start)
    end = new Date(query.end)
    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      start > end ||
      end - start > 366 * 24 * 60 * 60 * 1000
    ) {
      return null
    }
    end.setUTCHours(23, 59, 59, 999)
    start.setUTCHours(0, 0, 0, 0)
    return { start, end, range }
  }

  switch (range) {
    case 'today':
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
      break
    case '7d':
      start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      break
    case '90d':
      start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
      break
    case '12m':
      start = new Date(now)
      start.setUTCFullYear(start.getUTCFullYear() - 1)
      break
    case '30d':
      start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      break
    default:
      return null
  }

  return { start, end, range }
}

function classifyUserAgent(value = '') {
  const userAgent = value.slice(0, 1000)
  const device = /iPad|Tablet/i.test(userAgent)
    ? 'tablet'
    : /Mobile|Android|iPhone|iPod/i.test(userAgent)
      ? 'mobile'
      : /Windows NT|Macintosh|X11|Linux/i.test(userAgent)
        ? 'desktop'
        : 'other'
  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /Firefox\//.test(userAgent)
      ? 'Firefox'
      : /Chrome\//.test(userAgent) && !/Chromium\//.test(userAgent)
        ? 'Chrome'
        : /Safari\//.test(userAgent) && !/Chrome\//.test(userAgent)
          ? 'Safari'
          : 'Other'
  const operatingSystem = /Windows NT/.test(userAgent)
    ? 'Windows'
    : /Mac OS X/.test(userAgent)
      ? 'macOS'
      : /Android/.test(userAgent)
        ? 'Android'
        : /iPhone|iPad|iPod/.test(userAgent)
          ? 'iOS'
          : /Linux/.test(userAgent)
            ? 'Linux'
            : 'Other'

  return { device, browser, operatingSystem }
}

function getSource(referrer, currentHost = '') {
  try {
    const url = /^[a-z][a-z\d+.-]*:\/\//i.test(referrer)
      ? referrer
      : `https://${referrer}`
    const host = new URL(url).hostname.toLowerCase()
    if (host === currentHost.toLowerCase()) return 'Direct'
    return host.replace(/^www\./, '').slice(0, 255)
  } catch {
    return 'Direct'
  }
}

export async function collectAnalyticsEvent(request, response, next) {
  const body = request.body || {}
  const { visitorId, event, path, section, target } = body

  if (
    typeof visitorId !== 'string' ||
    visitorId.length < 16 ||
    visitorId.length > 80 ||
    !/^[a-z\d-]+$/i.test(visitorId) ||
    !allowedEvents.has(event) ||
    typeof path !== 'string' ||
    !path.startsWith('/') ||
    path.startsWith('//') ||
    path.length > 300 ||
    path.startsWith('/admin') ||
    (section !== undefined &&
      (typeof section !== 'string' || section.length > 100)) ||
    (target !== undefined &&
      (typeof target !== 'string' || target.length > 120)) ||
    (body.referrer !== undefined &&
      (typeof body.referrer !== 'string' || body.referrer.length > 255))
  ) {
    return response.status(400).json({ message: 'Provide a valid analytics event' })
  }

  try {
    const safePath = path.split(/[?#]/, 1)[0]
    const userAgent = classifyUserAgent(request.get('user-agent') || '')
    const safeSection = typeof section === 'string' ? section.trim().slice(0, 100) : ''
    const safeTarget = typeof target === 'string'
      ? target.replace(/[@<>]/g, '').trim().slice(0, 120)
      : ''
    const recentEvent = await AnalyticsEvent.exists({
      visitorId,
      event,
      path: safePath,
      ...(safeSection ? { section: safeSection } : {}),
      ...(safeTarget ? { target: safeTarget } : {}),
      createdAt: { $gte: new Date(Date.now() - 10_000) },
    })

    if (!recentEvent) {
      await AnalyticsEvent.create({
        visitorId,
        event,
        path: safePath,
        ...(safeSection ? { section: safeSection } : {}),
        ...(safeTarget ? { target: safeTarget } : {}),
        source: getSource(
          typeof body.referrer === 'string' ? body.referrer : '',
          (() => {
            try {
              return new URL(request.get('origin') || '').hostname
            } catch {
              return ''
            }
          })(),
        ),
        ...userAgent,
      })
    }

    response.status(202).json({ accepted: true })
  } catch (error) {
    next(error)
  }
}

function getPreviousRange({ start, end }) {
  const duration = end.getTime() - start.getTime()
  return {
    start: new Date(start.getTime() - duration - 1),
    end: new Date(start.getTime() - 1),
  }
}

async function getPeriodMetrics(start, end) {
  const [result = {}] = await AnalyticsEvent.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: '$visitorId',
        events: { $sum: 1 },
        visits: { $sum: { $cond: [{ $eq: ['$event', 'visit'] }, 1, 0] } },
        pageViews: {
          $sum: { $cond: [{ $eq: ['$event', 'page_view'] }, 1, 0] },
        },
        visits: {
          $sum: { $cond: [{ $eq: ['$event', 'visit'] }, 1, 0] },
        },
        contacts: {
          $sum: { $cond: [{ $eq: ['$event', 'contact_submission'] }, 1, 0] },
        },
        resumes: {
          $sum: { $cond: [{ $eq: ['$event', 'resume_download'] }, 1, 0] },
        },
      },
    },
    {
      $group: {
        _id: null,
        events: { $sum: '$events' },
        uniqueVisitors: { $sum: 1 },
        pageViews: { $sum: '$pageViews' },
        visits: { $sum: '$visits' },
        contacts: { $sum: '$contacts' },
        resumes: { $sum: '$resumes' },
      },
    },
    { $project: { _id: 0 } },
  ])
  return {
    events: result.events || 0,
    uniqueVisitors: result.uniqueVisitors || 0,
    pageViews: result.pageViews || 0,
    visits: result.visits || 0,
    contacts: result.contacts || 0,
    resumes: result.resumes || 0,
  }
}

function seriesPipeline(format) {
  return [
    {
      $group: {
        _id: { $dateToString: { format, date: '$createdAt' } },
        visitors: { $addToSet: '$visitorId' },
        visits: { $sum: { $cond: [{ $eq: ['$event', 'visit'] }, 1, 0] } },
        pageViews: { $sum: { $cond: [{ $eq: ['$event', 'page_view'] }, 1, 0] } },
        contacts: { $sum: { $cond: [{ $eq: ['$event', 'contact_submission'] }, 1, 0] } },
        resumes: { $sum: { $cond: [{ $eq: ['$event', 'resume_download'] }, 1, 0] } },
      },
    },
    {
      $project: {
        date: '$_id',
        visitors: { $size: '$visitors' },
        visits: 1,
        pageViews: 1,
        contacts: 1,
        resumes: 1,
      },
    },
    { $sort: { date: 1 } },
  ]
}

export async function getAnalyticsSummary(request, response, next) {
  const range = getDateRange(request.query)
  if (!range) {
    return response.status(400).json({ message: 'Provide a valid date range' })
  }

  try {
    const match = { createdAt: { $gte: range.start, $lte: range.end } }
    const previousRange = getPreviousRange(range)
    const [dashboardRows, previous, firstSeen] = await Promise.all([
      AnalyticsEvent.aggregate([
        { $match: match },
        {
          $facet: {
            totals: [
              {
                $group: {
                  _id: '$visitorId',
                  events: { $sum: 1 },
                  visits: { $sum: { $cond: [{ $eq: ['$event', 'visit'] }, 1, 0] } },
                  pageViews: { $sum: { $cond: [{ $eq: ['$event', 'page_view'] }, 1, 0] } },
                  contacts: { $sum: { $cond: [{ $eq: ['$event', 'contact_submission'] }, 1, 0] } },
                  resumes: { $sum: { $cond: [{ $eq: ['$event', 'resume_download'] }, 1, 0] } },
                },
              },
              {
                $group: {
                  _id: null,
                  events: { $sum: '$events' },
                  uniqueVisitors: { $sum: 1 },
                  visits: { $sum: '$visits' },
                  pageViews: { $sum: '$pageViews' },
                  contacts: { $sum: '$contacts' },
                  resumes: { $sum: '$resumes' },
                },
              },
              { $project: { _id: 0 } },
            ],
            daily: seriesPipeline('%Y-%m-%d'),
            weekly: seriesPipeline('%G-W%V'),
            monthly: seriesPipeline('%Y-%m'),
            yearly: seriesPipeline('%Y'),
            eventCounts: [
              { $group: { _id: '$event', count: { $sum: 1 } } },
              { $sort: { count: -1 } },
            ],
            pages: [
              { $match: { event: 'page_view' } },
              { $group: { _id: '$path', views: { $sum: 1 } } },
              { $sort: { views: -1 } },
              { $limit: 10 },
            ],
            projects: [
              { $match: { event: 'project_view' } },
              { $group: { _id: '$target', views: { $sum: 1 } } },
              { $sort: { views: -1 } },
              { $limit: 10 },
            ],
            sections: [
              { $match: { event: 'section_view' } },
              { $group: { _id: '$section', views: { $sum: 1 } } },
              { $sort: { views: -1 } },
              { $limit: 10 },
            ],
            sources: [
              { $match: { event: 'page_view' } },
              { $group: { _id: '$source', visits: { $sum: 1 } } },
              { $sort: { visits: -1 } },
              { $limit: 10 },
            ],
            devices: [
              { $group: { _id: '$device', count: { $sum: 1 } } },
              { $sort: { count: -1 } },
            ],
            browsers: [
              { $group: { _id: '$browser', count: { $sum: 1 } } },
              { $sort: { count: -1 } },
            ],
            operatingSystems: [
              { $group: { _id: '$operatingSystem', count: { $sum: 1 } } },
              { $sort: { count: -1 } },
            ],
          },
        },
      ]),
      getPeriodMetrics(previousRange.start, previousRange.end),
      AnalyticsEvent.aggregate([
        { $match: { createdAt: { $lte: range.end } } },
        { $group: { _id: '$visitorId', firstVisit: { $min: '$createdAt' } } },
        { $match: { firstVisit: { $gte: range.start, $lte: range.end } } },
        { $count: 'count' },
      ]),
    ])

    const dashboard = dashboardRows[0] || {}
    const totals = dashboard.totals?.[0] || {
      events: 0,
      uniqueVisitors: 0,
      visits: 0,
      pageViews: 0,
      contacts: 0,
      resumes: 0,
    }
    const timeSeries = {
      daily: dashboard.daily || [],
      weekly: dashboard.weekly || [],
      monthly: dashboard.monthly || [],
      yearly: dashboard.yearly || [],
    }
    const previousUnique = Math.max(0, totals.uniqueVisitors - (firstSeen[0]?.count || 0))
    const growth = (current, baseline) => ({
      value: current,
      previous: baseline,
      percent: baseline ? Math.round(((current - baseline) / baseline) * 1000) / 10 : null,
    })

    response.json({
      range,
      totals: {
        ...totals,
        newVisitors: firstSeen[0]?.count || 0,
        returningVisitors: previousUnique,
        contactConversion: totals.uniqueVisitors
          ? Math.round((totals.contacts / totals.uniqueVisitors) * 1000) / 10
          : 0,
      },
      growth: {
        visitors: growth(totals.uniqueVisitors, previous.uniqueVisitors),
        visits: growth(totals.visits, previous.visits),
        pageViews: growth(totals.pageViews, previous.pageViews),
        contacts: growth(totals.contacts, previous.contacts),
        resumes: growth(totals.resumes, previous.resumes),
      },
      daily: timeSeries.daily,
      trends: timeSeries,
      eventCounts: dashboard.eventCounts || [],
      pages: dashboard.pages || [],
      projects: dashboard.projects || [],
      sections: dashboard.sections || [],
      sources: dashboard.sources || [],
      devices: dashboard.devices || [],
      browsers: dashboard.browsers || [],
      operatingSystems: dashboard.operatingSystems || [],
      geography: [],
      geographyUnavailable: true,
    })
  } catch (error) {
    next(error)
  }
}

export async function getAnalyticsActivity(request, response, next) {
  const range = getDateRange(request.query)
  if (!range) {
    return response.status(400).json({ message: 'Provide a valid date range' })
  }

  const page = Math.min(100000, Math.max(1, Number.parseInt(request.query.page, 10) || 1))
  const limit = Math.min(100, Math.max(1, Number.parseInt(request.query.limit, 10) || 25))
  const filter = { createdAt: { $gte: range.start, $lte: range.end } }

  try {
    const [items, total] = await Promise.all([
      AnalyticsEvent.find(filter)
        .select('event path section target source device browser operatingSystem createdAt')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      AnalyticsEvent.countDocuments(filter),
    ])
    response.json({ items, page, limit, total, pages: Math.ceil(total / limit) })
  } catch (error) {
    next(error)
  }
}

export async function exportAnalyticsCsv(request, response, next) {
  const range = getDateRange(request.query)
  if (!range) {
    return response.status(400).json({ message: 'Provide a valid date range' })
  }

  try {
    const items = await AnalyticsEvent.find({
      createdAt: { $gte: range.start, $lte: range.end },
    })
      .select('event path section target source device browser operatingSystem createdAt')
      .sort({ createdAt: -1 })
      .limit(50000)
      .lean()
    const columns = ['createdAt', 'event', 'path', 'section', 'target', 'source', 'device', 'browser', 'operatingSystem']
    const csvValue = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
    const csv = [
      columns.join(','),
      ...items.map((item) => columns.map((column) => csvValue(item[column])).join(',')),
    ].join('\r\n')

    response
      .set('Content-Type', 'text/csv; charset=utf-8')
      .set('Content-Disposition', 'attachment; filename="portfolio-analytics.csv"')
      .send(csv)
  } catch (error) {
    next(error)
  }
}
