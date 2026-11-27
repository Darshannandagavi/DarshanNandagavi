import assert from 'node:assert/strict'
import test from 'node:test'
import cookieParser from 'cookie-parser'
import express from 'express'
import Admin from '../models/Admin.js'
import AnalyticsEvent from '../models/AnalyticsEvent.js'
import { createAdminToken } from '../config/adminSession.js'
import adminRoutes from '../routes/adminRoutes.js'
import analyticsRoutes from '../routes/analyticsRoutes.js'
import contactRoutes from '../routes/contactRoutes.js'

test('insights endpoints require admin authentication and reject invalid input', async () => {
  const originalEnvironment = {
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
    CLIENT_URL: process.env.CLIENT_URL,
    NODE_ENV: process.env.NODE_ENV,
  }
  const originalFindById = Admin.findById
  const originalAnalyticsExists = AnalyticsEvent.exists
  const originalAnalyticsCreate = AnalyticsEvent.create
  const originalAnalyticsAggregate = AnalyticsEvent.aggregate
  const recordedEvents = []
  const admin = {
    _id: '507f1f77bcf86cd799439011',
    email: 'admin@example.com',
    sessionVersion: 0,
  }
  const secret = 'test-session-secret-that-is-at-least-32-chars'
  Object.assign(process.env, {
    ADMIN_SESSION_SECRET: secret,
    CLIENT_URL: 'http://localhost:5173',
    NODE_ENV: 'test',
  })
  Admin.findById = () => ({
    select() {
      return this
    },
    lean: async () => admin,
  })

  const app = express()
  app.use(express.json(), cookieParser())
  app.use('/api/admin', adminRoutes)
  app.use('/api/analytics', analyticsRoutes)
  app.use('/api/contact', contactRoutes)
  const server = app.listen(0, '127.0.0.1')

  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve)
      server.once('error', reject)
    })
    const baseUrl = `http://127.0.0.1:${server.address().port}`
    const unauthorized = await fetch(`${baseUrl}/api/admin/contacts`)
    assert.equal(unauthorized.status, 401)

    const token = createAdminToken(admin, secret)
    const headers = {
      Cookie: `portfolio_admin_session=${token}`,
      Origin: 'http://localhost:5173',
      'Content-Type': 'application/json',
    }
    const invalidSummary = await fetch(
      `${baseUrl}/api/admin/analytics/summary?range=unknown`,
      { headers },
    )
    assert.equal(invalidSummary.status, 400)

    const invalidContactFilter = await fetch(
      `${baseUrl}/api/admin/contacts?status=unknown`,
      { headers },
    )
    assert.equal(invalidContactFilter.status, 400)

    const invalidContactUpdate = await fetch(
      `${baseUrl}/api/admin/contacts/507f1f77bcf86cd799439011`,
      {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status: 'invalid' }),
      },
    )
    assert.equal(invalidContactUpdate.status, 400)

    const invalidBulkAction = await fetch(`${baseUrl}/api/admin/contacts/bulk`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ ids: [], action: 'delete' }),
    })
    assert.equal(invalidBulkAction.status, 400)

    const invalidEvent = await fetch(`${baseUrl}/api/analytics/events`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        visitorId: 'visitor-id-long-enough',
        event: 'page_view',
        path: '/admin',
      }),
    })
    assert.equal(invalidEvent.status, 400)

    AnalyticsEvent.exists = async (filter) => recordedEvents.some((item) =>
      item.visitorId === filter.visitorId &&
      item.event === filter.event &&
      item.path === filter.path &&
      item.createdAt >= filter.createdAt.$gte,
    )
    AnalyticsEvent.create = async (event) => {
      recordedEvents.push({ ...event, createdAt: new Date() })
    }
    const analyticsEvent = {
      visitorId: 'visitor-id-long-enough',
      event: 'page_view',
      path: '/projects/demo?email=private@example.com',
      referrer: 'source.example',
    }
    const firstEvent = await fetch(`${baseUrl}/api/analytics/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
      body: JSON.stringify(analyticsEvent),
    })
    assert.equal(firstEvent.status, 202)
    const duplicateEvent = await fetch(`${baseUrl}/api/analytics/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
      body: JSON.stringify(analyticsEvent),
    })
    assert.equal(duplicateEvent.status, 202)
    assert.equal(recordedEvents.length, 1)
    assert.equal(recordedEvents[0].path, '/projects/demo')
    assert.equal(recordedEvents[0].source, 'source.example')
    assert.equal('ip' in recordedEvents[0], false)

    AnalyticsEvent.aggregate = async (pipeline) => {
      if (pipeline[1]?.$facet) {
        return [{
          totals: [{ events: 8, uniqueVisitors: 3, visits: 4, pageViews: 5, contacts: 2, resumes: 1 }],
          daily: [{ date: '2026-01-01', visitors: 3, visits: 4, pageViews: 5, contacts: 2, resumes: 1 }],
          weekly: [],
          monthly: [],
          yearly: [],
          eventCounts: [],
          pages: [],
          projects: [],
          sections: [],
          sources: [],
          devices: [],
          browsers: [],
          operatingSystems: [],
        }]
      }
      if (pipeline[0]?.$match?.createdAt?.$lte && !pipeline[0].$match.createdAt.$gte) {
        return [{ count: 1 }]
      }
      return [{ events: 4, uniqueVisitors: 2, visits: 2, pageViews: 3, contacts: 1, resumes: 0 }]
    }
    const summaryResponse = await fetch(
      `${baseUrl}/api/admin/analytics/summary?range=7d`,
      { headers },
    )
    assert.equal(summaryResponse.status, 200)
    const summary = await summaryResponse.json()
    assert.equal(summary.totals.uniqueVisitors, 3)
    assert.equal(summary.totals.newVisitors, 1)
    assert.equal(summary.totals.returningVisitors, 2)
    assert.equal(summary.totals.contactConversion, 66.7)
    assert.equal(summary.growth.visitors.percent, 50)

    const publicContactList = await fetch(`${baseUrl}/api/contact`)
    assert.equal(publicContactList.status, 404)
  } finally {
    await new Promise((resolve) => server.close(resolve))
    Admin.findById = originalFindById
    AnalyticsEvent.exists = originalAnalyticsExists
    AnalyticsEvent.create = originalAnalyticsCreate
    AnalyticsEvent.aggregate = originalAnalyticsAggregate
    for (const [key, value] of Object.entries(originalEnvironment)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})
