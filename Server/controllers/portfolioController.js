import Portfolio from '../models/Portfolio.js'
import HeroAppearance from '../models/HeroAppearance.js'
import { normalizeHeroAppearance } from '../config/heroAppearance.js'

export async function getPortfolio(_request, response, next) {
  try {
    const portfolio = await Portfolio.findOne({ key: 'main' }).lean()

    if (!portfolio) {
      return response.status(404).json({ message: 'Portfolio content not found' })
    }

    const heroAppearance = await HeroAppearance.findOne({ key: 'main' }).lean()
    response.json({
      ...portfolio.content,
      heroAppearance: normalizeHeroAppearance(heroAppearance),
    })
  } catch (error) {
    next(error)
  }
}
