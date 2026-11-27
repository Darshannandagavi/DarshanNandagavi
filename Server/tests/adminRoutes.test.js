import assert from 'node:assert/strict'
import test from 'node:test'
import cookieParser from 'cookie-parser'
import express from 'express'
import adminRoutes from '../routes/adminRoutes.js'
import { hashAdminPassword } from '../config/adminPassword.js'
import Admin from '../models/Admin.js'
import HeroAppearance from '../models/HeroAppearance.js'
import Portfolio from '../models/Portfolio.js'
import portfolioRoutes from '../routes/portfolioRoutes.js'

test('admin login protects editing routes and issues a signed upload request', async () => {
  const originalEnvironment = {
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
    CLIENT_URL: process.env.CLIENT_URL,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    NODE_ENV: process.env.NODE_ENV,
    COOKIE_SAME_SITE: process.env.COOKIE_SAME_SITE,
  }
  const originalFindOne = Admin.findOne
  const originalFindById = Admin.findById
  const originalFindOneAndUpdate = Admin.findOneAndUpdate
  const originalPortfolioFindOne = Portfolio.findOne
  const originalPortfolioFindOneAndUpdate = Portfolio.findOneAndUpdate
  const originalHeroAppearanceFindOne = HeroAppearance.findOne
  const originalHeroAppearanceFindOneAndUpdate = HeroAppearance.findOneAndUpdate
  const passwordHash = await hashAdminPassword(
    'test-password-that-is-long-enough',
  )
  const admin = {
    _id: '507f1f77bcf86cd799439011',
    email: 'admin@example.com',
    passwordHash,
    sessionVersion: 0,
  }
  const adminQuery = () => {
    const snapshot = { ...admin }
    const query = {
      select() {
        return query
      },
      lean: async () => ({ ...snapshot }),
      then: (resolve, reject) => Promise.resolve(snapshot).then(resolve, reject),
    }

    return query
  }

  Object.assign(process.env, {
    ADMIN_SESSION_SECRET: 'test-session-secret-that-is-at-least-32-chars',
    CLIENT_URL: 'http://localhost:5173',
    CLOUDINARY_CLOUD_NAME: 'demo-cloud',
    CLOUDINARY_API_KEY: 'demo-key',
    CLOUDINARY_API_SECRET: 'demo-cloudinary-secret',
    NODE_ENV: 'development',
    COOKIE_SAME_SITE: 'lax',
  })

  Admin.findOne = (filter) => ({
    select: async () => (filter.email === admin.email ? admin : null),
  })
  Admin.findById = adminQuery
  Admin.findOneAndUpdate = (_filter, update) => {
    Object.assign(admin, update.$set)
    admin.sessionVersion += update.$inc.sessionVersion
    return adminQuery()
  }
  Portfolio.findOneAndUpdate = () => ({
    lean: async () => ({ content: { identity: {}, projectDetails: {} } }),
  })
  let storedHeroAppearance = null
  HeroAppearance.findOne = () => ({
    lean: async () => storedHeroAppearance,
  })

  const app = express()
  app.use(express.json())
  app.use(cookieParser())
  app.use('/api/portfolio', portfolioRoutes)
  app.use('/api/admin', adminRoutes)
  const server = app.listen(0, '127.0.0.1')

  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve)
      server.once('error', reject)
    })

    const address = server.address()
    const baseUrl = `http://127.0.0.1:${address.port}/api/admin`
    const publicBaseUrl = `http://127.0.0.1:${address.port}/api/portfolio`
    const originHeaders = { Origin: 'http://localhost:5173' }

    const publicHeroSettings = await fetch(`${publicBaseUrl}/hero-appearance`)
    assert.equal(publicHeroSettings.status, 200)
    const publicDefaults = await publicHeroSettings.json()
    assert.equal(publicDefaults.settings.heroStyleEnabled, false)
    assert.equal(publicDefaults.settings.themeSelectorEnabled, false)
    assert.equal(publicDefaults.settings.defaultTheme, 'original')

    Portfolio.findOne = () => ({
      lean: async () => ({ content: { projectDetails: {} } }),
    })
    const publicPortfolio = await fetch(publicBaseUrl)
    assert.equal(publicPortfolio.status, 200)
    assert.equal((await publicPortfolio.json()).heroAppearance.defaultTheme, 'original')

    const deniedOrigin = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { Origin: 'https://untrusted.example', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@example.com',
        password: 'test-password-that-is-long-enough',
      }),
    })
    assert.equal(deniedOrigin.status, 403)

    const deniedLogin = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { ...originHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.com', password: 'wrong-password' }),
    })
    assert.equal(deniedLogin.status, 401)

    const login = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { ...originHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@example.com',
        password: 'test-password-that-is-long-enough',
      }),
    })
    assert.equal(login.status, 200)
    const cookie = login.headers.get('set-cookie')?.split(';')[0]
    assert.ok(cookie?.startsWith('portfolio_admin_session='))

    const unauthorizedHeroSettings = await fetch(`${baseUrl}/hero-appearance`, {
      headers: originHeaders,
    })
    assert.equal(unauthorizedHeroSettings.status, 401)

    const content = await fetch(`${baseUrl}/content`, {
      headers: { Cookie: cookie },
    })
    assert.equal(content.status, 200)

    const editableHeroSettings = {
      ...publicDefaults.settings,
      heroStyleEnabled: true,
      themeSelectorEnabled: true,
      defaultTheme: 'ocean',
    }
    HeroAppearance.findOneAndUpdate = (_filter, update) => {
      storedHeroAppearance = structuredClone(update.$set)
      return { lean: async () => storedHeroAppearance }
    }
    const heroSettingsUpdate = await fetch(`${baseUrl}/hero-appearance`, {
      method: 'PUT',
      headers: {
        ...originHeaders,
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ settings: editableHeroSettings }),
    })
    assert.equal(heroSettingsUpdate.status, 200)
    assert.deepEqual((await heroSettingsUpdate.json()).settings, editableHeroSettings)

    const invalidHeroSettings = {
      ...editableHeroSettings,
      presets: {
        ...editableHeroSettings.presets,
        ocean: { ...editableHeroSettings.presets.ocean, waveColor: 'blue' },
      },
    }
    const invalidHeroSettingsUpdate = await fetch(`${baseUrl}/hero-appearance`, {
      method: 'PUT',
      headers: {
        ...originHeaders,
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ settings: invalidHeroSettings }),
    })
    assert.equal(invalidHeroSettingsUpdate.status, 400)
    assert.equal(storedHeroAppearance.presets.ocean.waveColor, '#2293d5')

    const resetHeroSettings = await fetch(`${baseUrl}/hero-appearance/reset`, {
      method: 'POST',
      headers: { ...originHeaders, Cookie: cookie },
    })
    assert.equal(resetHeroSettings.status, 200)
    assert.equal((await resetHeroSettings.json()).settings.heroStyleEnabled, false)
    assert.equal(storedHeroAppearance.defaultTheme, 'original')

    let updatedSection
    const updatedIdentity = { fullName: 'Updated Portfolio Name' }
    Portfolio.findOneAndUpdate = (_filter, update) => {
      updatedSection = update.$set
      return {
        lean: async () => ({
          content: { identity: updatedIdentity },
        }),
      }
    }

    const sectionUpdate = await fetch(`${baseUrl}/content/identity`, {
      method: 'PATCH',
      headers: {
        ...originHeaders,
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ value: updatedIdentity }),
    })
    assert.equal(sectionUpdate.status, 200)
    assert.deepEqual(await sectionUpdate.json(), {
      section: 'identity',
      value: updatedIdentity,
    })
    assert.deepEqual(updatedSection, { 'content.identity': updatedIdentity })

    const updatedSectionCopy = {
      skills: {
        label: 'Skills',
        title: 'Technologies I use',
        description: 'Updated section introduction',
      },
    }
    Portfolio.findOneAndUpdate = (_filter, update) => {
      updatedSection = update.$set
      return {
        lean: async () => ({
          content: { sectionCopy: updatedSectionCopy },
        }),
      }
    }

    const sectionCopyUpdate = await fetch(`${baseUrl}/content/sectionCopy`, {
      method: 'PATCH',
      headers: {
        ...originHeaders,
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ value: updatedSectionCopy }),
    })
    assert.equal(sectionCopyUpdate.status, 200)
    assert.deepEqual(await sectionCopyUpdate.json(), {
      section: 'sectionCopy',
      value: updatedSectionCopy,
    })
    assert.deepEqual(updatedSection, { 'content.sectionCopy': updatedSectionCopy })

    const updatedTheme = {
      primary: '#1A73E8',
      primaryHover: '#1557B0',
      bgPrimary: '#F8F9FA',
      bgSecondary: '#F1F3F4',
      bgCard: '#FFFFFF',
      textPrimary: '#202124',
      textSecondary: '#5F6368',
      borderColor: '#DADCE0',
    }
    Portfolio.findOneAndUpdate = (_filter, update) => {
      updatedSection = update.$set
      return {
        lean: async () => ({
          content: { theme: updatedTheme },
        }),
      }
    }

    const themeUpdate = await fetch(`${baseUrl}/content/theme`, {
      method: 'PATCH',
      headers: {
        ...originHeaders,
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ value: updatedTheme }),
    })
    assert.equal(themeUpdate.status, 200)
    assert.deepEqual(await themeUpdate.json(), {
      section: 'theme',
      value: updatedTheme,
    })
    assert.deepEqual(updatedSection, { 'content.theme': updatedTheme })

    const invalidThemeUpdate = await fetch(`${baseUrl}/content/theme`, {
      method: 'PATCH',
      headers: {
        ...originHeaders,
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        value: { ...updatedTheme, primary: 'var(--attacker-controlled)' },
      }),
    })
    assert.equal(invalidThemeUpdate.status, 400)
    assert.deepEqual(updatedSection, { 'content.theme': updatedTheme })

    const legacyTheme = {
      background: '#101820',
      primary: '#39b8a5',
      card: '#192630',
      text: '#e8f1f2',
      muted: '#a1b5b8',
      border: '#34464b',
    }
    Portfolio.findOneAndUpdate = (_filter, update) => {
      updatedSection = update.$set
      return {
        lean: async () => ({
          content: { theme: legacyTheme },
        }),
      }
    }
    const legacyThemeUpdate = await fetch(`${baseUrl}/content/theme`, {
      method: 'PATCH',
      headers: {
        ...originHeaders,
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ value: legacyTheme }),
    })
    assert.equal(legacyThemeUpdate.status, 200)

    const projectDetailsUpdate = await fetch(`${baseUrl}/content/projectDetails`, {
      method: 'PATCH',
      headers: {
        ...originHeaders,
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ value: {} }),
    })
    assert.equal(projectDetailsUpdate.status, 400)

    const storedProjects = {
      first: { title: 'First project', category: 'Client', order: 0 },
      second: { title: 'Second project', category: 'Personal', order: 1 },
    }
    Portfolio.findOne = () => ({
      lean: async () => ({ content: { projectDetails: storedProjects } }),
    })
    let reorderUpdate
    Portfolio.findOneAndUpdate = (_filter, update) => {
      reorderUpdate = update.$set
      const projectDetails = structuredClone(storedProjects)
      for (const [path, value] of Object.entries(reorderUpdate)) {
        const [, , key, field] = path.split('.')
        projectDetails[key][field] = value
      }
      return {
        lean: async () => ({ content: { projectDetails } }),
      }
    }

    const reorderResponse = await fetch(`${baseUrl}/projects/reorder`, {
      method: 'PUT',
      headers: {
        ...originHeaders,
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        items: [
          { key: 'second', category: 'Client' },
          { key: 'first', category: 'Client' },
        ],
      }),
    })
    assert.equal(reorderResponse.status, 200)
    const reordered = await reorderResponse.json()
    assert.equal(reordered.projectDetails.second.order, 0)
    assert.equal(reordered.projectDetails.second.category, 'Client')
    assert.equal(reordered.projectDetails.first.order, 1)
    assert.deepEqual(reorderUpdate, {
      'content.projectDetails.second.order': 0,
      'content.projectDetails.second.category': 'Client',
      'content.projectDetails.first.order': 1,
      'content.projectDetails.first.category': 'Client',
    })

    const invalidReorder = await fetch(`${baseUrl}/projects/reorder`, {
      method: 'PUT',
      headers: {
        ...originHeaders,
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        items: [
          { key: 'second', category: 'Client' },
          { key: 'second', category: 'Client' },
        ],
      }),
    })
    assert.equal(invalidReorder.status, 409)

    const session = await fetch(`${baseUrl}/session`, {
      headers: { Cookie: cookie },
    })
    assert.equal(session.status, 200)

    const unauthorizedEdit = await fetch(`${baseUrl}/content`, {
      headers: originHeaders,
    })
    assert.equal(unauthorizedEdit.status, 401)

    const passwordChange = await fetch(`${baseUrl}/password`, {
      method: 'POST',
      headers: {
        ...originHeaders,
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        currentPassword: 'test-password-that-is-long-enough',
        newPassword: 'a-different-strong-password',
      }),
    })
    assert.equal(passwordChange.status, 200)
    const updatedCookie = passwordChange.headers.get('set-cookie')?.split(';')[0]

    const oldSession = await fetch(`${baseUrl}/session`, {
      headers: { Cookie: cookie },
    })
    assert.equal(oldSession.status, 401)

    const refreshedSession = await fetch(`${baseUrl}/session`, {
      headers: { Cookie: updatedCookie },
    })
    assert.equal(refreshedSession.status, 200)

    const signatureResponse = await fetch(`${baseUrl}/uploads/signature`, {
      method: 'POST',
      headers: { ...originHeaders, Cookie: updatedCookie },
    })
    assert.equal(signatureResponse.status, 200)
    const signature = await signatureResponse.json()
    assert.equal(signature.cloudName, 'demo-cloud')
    assert.match(signature.signature, /^[a-f0-9]{40}$/)
  } finally {
    await new Promise((resolve) => server.close(resolve))
    Admin.findOne = originalFindOne
    Admin.findById = originalFindById
    Admin.findOneAndUpdate = originalFindOneAndUpdate
    Portfolio.findOne = originalPortfolioFindOne
    Portfolio.findOneAndUpdate = originalPortfolioFindOneAndUpdate
    HeroAppearance.findOne = originalHeroAppearanceFindOne
    HeroAppearance.findOneAndUpdate = originalHeroAppearanceFindOneAndUpdate

    for (const [key, value] of Object.entries(originalEnvironment)) {
      if (value === undefined) {
        delete process.env[key]
      } else {
        process.env[key] = value
      }
    }
  }
})
