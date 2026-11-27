import dotenv from 'dotenv'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import connectDatabase from './config/db.js'
import contactRoutes from './routes/contactRoutes.js'
import geminiRoutes from './routes/geminiRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import portfolioRoutes from './routes/portfolioRoutes.js'
import analyticsRoutes from './routes/analyticsRoutes.js'
import { getAllowedOrigins } from './config/origins.js'

const backendDirectory = dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: resolve(backendDirectory, '.env') })
dotenv.config({ path: resolve(backendDirectory, '..', '.env') })

const app = express()
const port = Number(process.env.PORT) || 8000
app.set("trust proxy", 1);
app.use(helmet())
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || getAllowedOrigins().has(origin)) {
        return callback(null, true)
      }

      callback(new Error('Origin is not allowed by CORS'))
    },
    credentials: true,
  }),
)
app.use(express.json({ limit: '2mb' }))
app.use(cookieParser())

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', database: mongoose.connection.readyState === 1 })
})

app.use('/api/portfolio', portfolioRoutes)
app.use('/api/contact', contactRoutes)
app.use('/api/analytics', analyticsRoutes)
app.use('/api/gemini', geminiRoutes)
app.use('/api/admin', adminRoutes)
app.use("/portfolio", portfolioRoutes);
app.use((error, _request, response, _next) => {
  console.error(error)

  if (error.type === 'entity.parse.failed') {
    return response.status(400).json({ message: 'Request body must be valid JSON' })
  }

  if (error.type === 'entity.too.large') {
    return response.status(413).json({ message: 'Request body is too large' })
  }

  response.status(500).json({ message: 'An unexpected server error occurred' })
})

async function startServer() {
  await connectDatabase()

  const server = app.listen(port, () => {
    console.log(`API server listening on port ${port}`)
  })

  const shutdown = async () => {
    server.close(async () => {
      await mongoose.disconnect()
      process.exit(0)
    })
  }

  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
}

startServer().catch((error) => {
  console.error('Failed to start API server:', error)
  process.exitCode = 1
})
