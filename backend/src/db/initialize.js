import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { pool } from './pool.js'

const schemaPath = new URL('../../schema.sql', import.meta.url)

export async function initializeDatabase() {
  await pool.query(await readFile(fileURLToPath(schemaPath), 'utf8'))
  await pool.query('SELECT 1')
}
