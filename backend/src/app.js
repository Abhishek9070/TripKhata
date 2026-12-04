import cors from 'cors'
import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import authRoutes from './routes/auth-routes.js'
import expenseRoutes from './routes/expense-routes.js'
import tripRoutes from './routes/trip-routes.js'
import { errorHandler, notFound } from './middleware/error-handler.js'
import { loadConfig } from './config/env.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const uploadDirectory = path.resolve(here, '..', 'uploads')

export function createApp() {
  const { allowedOrigins, imageStorage } = loadConfig()
  const app = express()

  app.disable('x-powered-by')
  app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : false }))
  app.use(express.json({ limit: '1mb' }))
  if (imageStorage === 'local') app.use('/uploads', express.static(uploadDirectory))
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
  app.use('/api/auth', authRoutes)
  app.use('/api/trips', tripRoutes)
  app.use('/api/trips/:tripId/expenses', expenseRoutes)
  app.use(notFound)
  app.use(errorHandler)

  return app
}
