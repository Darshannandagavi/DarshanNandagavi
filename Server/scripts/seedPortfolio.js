import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import connectDatabase from '../config/db.js'
import Portfolio from '../models/Portfolio.js'
import {
  applyPortfolioOverrides,
  mergePortfolioContent,
} from '../data/mergePortfolioContent.js'

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..')
dotenv.config({ path: resolve(backendDirectory, '.env') })
dotenv.config({ path: resolve(backendDirectory, '..', '.env') })

const seedContent = JSON.parse(
  await readFile(resolve(backendDirectory, 'data', 'portfolioSeed.json'), 'utf8'),
)
const formOverrides = JSON.parse(
  await readFile(
    resolve(backendDirectory, 'data', 'portfolioFormOverrides.json'),
    'utf8',
  ),
)

async function seedPortfolio() {
  await connectDatabase()

  const existing = await Portfolio.findOne({ key: 'main' }).lean()
  const mergedContent = mergePortfolioContent(
    existing?.content || {},
    seedContent,
  )
  const content = applyPortfolioOverrides(mergedContent, formOverrides)

  await Portfolio.findOneAndUpdate(
    { key: 'main' },
    { $set: { content } },
    { new: true, upsert: true, runValidators: true },
  )

  console.log('Portfolio content merged. Existing non-empty values were preserved.')
}

seedPortfolio()
  .catch((error) => {
    console.error('Failed to seed portfolio content:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect()
    }
  })
