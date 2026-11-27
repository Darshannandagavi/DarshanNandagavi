import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import {
  createGeminiLiveToken,
  generateGeminiText,
} from '../controllers/geminiController.js'

const router = Router()

const textRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many assistant requests. Please try again later.' },
})

const liveTokenRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many voice sessions. Please try again later.' },
})

router.post('/text', textRateLimit, generateGeminiText)
router.post('/live-token', liveTokenRateLimit, createGeminiLiveToken)

export default router
