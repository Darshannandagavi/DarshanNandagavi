import HeroAppearance from '../models/HeroAppearance.js'
import {
  createDefaultHeroAppearance,
  normalizeHeroAppearance,
  validateHeroAppearance,
} from '../config/heroAppearance.js'

const singletonFilter = { key: 'main' }

async function loadHeroAppearance() {
  const settings = await HeroAppearance.findOne(singletonFilter).lean()
  return normalizeHeroAppearance(settings)
}

async function saveHeroAppearance(settings) {
  const saved = await HeroAppearance.findOneAndUpdate(
    singletonFilter,
    { $set: settings },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).lean()
  return normalizeHeroAppearance(saved)
}

export async function getPublicHeroAppearance(_request, response, next) {
  try {
    response.json({ settings: await loadHeroAppearance() })
  } catch (error) {
    next(error)
  }
}

export async function getAdminHeroAppearance(_request, response, next) {
  try {
    response.json({ settings: await loadHeroAppearance() })
  } catch (error) {
    next(error)
  }
}

export async function updateHeroAppearance(request, response, next) {
  const result = validateHeroAppearance(request.body?.settings)
  if (result.error) {
    return response.status(400).json({ message: result.error })
  }

  try {
    response.json({ settings: await saveHeroAppearance(result.settings) })
  } catch (error) {
    next(error)
  }
}

export async function resetHeroAppearance(_request, response, next) {
  try {
    response.json({
      settings: await saveHeroAppearance(createDefaultHeroAppearance()),
    })
  } catch (error) {
    next(error)
  }
}
