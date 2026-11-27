import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { collectAnalyticsEvent } from '../controllers/analyticsController.js'

const router = Router()

const eventRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many analytics events. Please retry later.' },
})

router.post('/events', eventRateLimit, collectAnalyticsEvent)

export default router
