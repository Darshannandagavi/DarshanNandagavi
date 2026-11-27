import { Router } from 'express'
import { getPortfolio } from '../controllers/portfolioController.js'
import { getPublicHeroAppearance } from '../controllers/heroAppearanceController.js'

const router = Router()

router.get('/hero-appearance', getPublicHeroAppearance)
router.get('/', getPortfolio)

export default router
