import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import connectDatabase from '../config/db.js'
import { createEmptyPortfolioContent } from '../data/emptyPortfolio.js'
import Portfolio from '../models/Portfolio.js'

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..')
dotenv.config({ path: resolve(backendDirectory, '.env') })
dotenv.config({ path: resolve(backendDirectory, '..', '.env') })

async function resetPortfolio() {
  await connectDatabase()
  await Portfolio.updateOne(
    { key: 'main' },
    { $set: { content: createEmptyPortfolioContent() } },
    { upsert: true, runValidators: true },
  )
  console.log('Portfolio content cleared. The admin form now starts empty.')
}

resetPortfolio()
  .catch((error) => {
    console.error('Failed to clear portfolio content:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect()
    }
  })
