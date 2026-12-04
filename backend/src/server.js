import 'dotenv/config'
import { createApp } from './app.js'
import { loadConfig } from './config/env.js'
import { initializeDatabase } from './db/initialize.js'
import { pool } from './db/pool.js'

const config = loadConfig()
await initializeDatabase()
console.log('Connected to Supabase Postgres.')

const app = createApp()
const server = app.listen(config.port, () => {
  console.log(`TripKhata API listening on port ${config.port}.`)
})

let isShuttingDown = false
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    if (isShuttingDown) return
    isShuttingDown = true
    server.close(async () => {
      await pool.end()
      process.exit(0)
    })
  })
}
