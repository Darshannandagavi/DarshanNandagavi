import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { createContactMessage } from '../controllers/contactController.js'

const router = Router()

const contactRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many messages. Please try again later.' },
})

router.post('/', contactRateLimit, createContactMessage)

export default router
