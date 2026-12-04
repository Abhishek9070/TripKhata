import pg from 'pg'
import { loadConfig } from '../config/env.js'

const { Pool, types } = pg
types.setTypeParser(20, Number)
types.setTypeParser(1700, Number)

const { databaseUrl } = loadConfig()

export const pool = new Pool({
  connectionString: databaseUrl,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
})

pool.on('error', (error) => {
  console.error('Unexpected idle Postgres client error:', error)
})

export const query = (sql, params = []) => pool.query(sql, params)
export const get = async (sql, params = []) => (await query(sql, params)).rows[0]
export const all = async (sql, params = []) => (await query(sql, params)).rows
