import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import {
  changeAdminPassword,
  createCloudinarySignature,
  deleteProject,
  getAdminContent,
  login,
  logout,
  reorderProjects,
  saveProject,
  updateAdminContent,
  updateAdminContentSection,
} from '../controllers/adminController.js'
import {
  addContactNote,
  bulkUpdateContacts,
  deleteContact,
  getContactStats,
  getContactReplyTemplates,
  listContacts,
  sendContactReply,
  updateContact,
} from '../controllers/contactAdminController.js'
import {
  exportAnalyticsCsv,
  getAnalyticsActivity,
  getAnalyticsSummary,
} from '../controllers/analyticsController.js'
import {
  getAdminHeroAppearance,
  resetHeroAppearance,
  updateHeroAppearance,
} from '../controllers/heroAppearanceController.js'
import { requireAdmin, requireAdminOrigin } from '../middleware/adminAuth.js'
import { getGitHubSnapshot } from '../services/githubService.js'

const router = Router()

const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again later.' },
})
const githubRefreshRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 3,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'GitHub refresh is temporarily rate limited. Try again shortly.' },
})

router.post('/login', loginRateLimit, requireAdminOrigin, login)
router.get('/session', requireAdmin, (_request, response) => {
  response.json({ authenticated: true })
})
router.post('/logout', requireAdminOrigin, requireAdmin, logout)

router.use(requireAdminOrigin, requireAdmin)
router.get('/content', getAdminContent)
router.put('/content', updateAdminContent)
router.patch('/content/:section', updateAdminContentSection)
router.post('/password', changeAdminPassword)
router.put('/projects/reorder', reorderProjects)
router.put('/projects/:key', saveProject)
router.delete('/projects/:key', deleteProject)
router.post('/uploads/signature', createCloudinarySignature)
router.get('/hero-appearance', getAdminHeroAppearance)
router.put('/hero-appearance', updateHeroAppearance)
router.post('/hero-appearance/reset', resetHeroAppearance)
router.get('/analytics/summary', getAnalyticsSummary)
router.get('/analytics/activity', getAnalyticsActivity)
router.get('/analytics/export.csv', exportAnalyticsCsv)
router.get('/contacts/stats', getContactStats)
router.get('/contacts/templates', getContactReplyTemplates)
router.get('/contacts', listContacts)
router.post('/contacts/bulk', bulkUpdateContacts)
router.patch('/contacts/:id', updateContact)
router.post('/contacts/:id/notes', addContactNote)
router.post('/contacts/:id/reply', sendContactReply)
router.delete('/contacts/:id', deleteContact)
async function sendGitHubSnapshot(forceRefresh, response) {
  try {
    response.json(await getGitHubSnapshot({ forceRefresh }))
  } catch (error) {
    console.warn('GitHub API request failed:', error.message)
    response.status(503).json({
      message: error.status === 403
        ? 'GitHub rate limit reached. Try again after the rate limit resets.'
        : 'GitHub is temporarily unavailable and no cached profile data exists.',
    })
  }
}

router.get('/github', (_request, response) => sendGitHubSnapshot(false, response))
router.post('/github/refresh', githubRefreshRateLimit, (_request, response) => sendGitHubSnapshot(true, response))

export default router
