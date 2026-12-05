import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { pool } from './pool.js'

const schemaPath = new URL('../../schema.sql', import.meta.url)

export async function initializeDatabase() {
  await pool.query(await readFile(fileURLToPath(schemaPath), 'utf8'))
  await pool.query(`
    ALTER TABLE expenses
    ADD COLUMN IF NOT EXISTS extra_unit_price NUMERIC(12, 2)
  `)
  await pool.query(`
    ALTER TABLE expenses
    ADD COLUMN IF NOT EXISTS created_by BIGINT REFERENCES users(id) ON DELETE SET NULL
  `)
  await pool.query(`
    ALTER TABLE trips
    ADD COLUMN IF NOT EXISTS created_by BIGINT REFERENCES users(id) ON DELETE SET NULL
  `)
  await pool.query(`
    UPDATE trips AS trip
    SET created_by = (
      SELECT member.user_id
      FROM members AS member
      WHERE member.trip_id = trip.id
      ORDER BY member.created_at, member.id
      LIMIT 1
    )
    WHERE trip.created_by IS NULL
      AND EXISTS (
        SELECT 1 FROM members AS member
        WHERE member.trip_id = trip.id AND member.user_id IS NOT NULL
      )
  `)
  await pool.query(`
    ALTER TABLE expense_shares
    ADD COLUMN IF NOT EXISTS extra_unit_price NUMERIC(12, 2)
  `)
  await pool.query(`
    ALTER TABLE expense_shares
    ADD COLUMN IF NOT EXISTS extra_charge NUMERIC(12, 2)
  `)
  await pool.query(`
    UPDATE expense_shares AS share
    SET extra_unit_price = expense.extra_unit_price
    FROM expenses AS expense
    WHERE expense.id = share.expense_id
      AND share.quantity > 1
      AND share.extra_unit_price IS NULL
      AND expense.extra_unit_price IS NOT NULL
  `)
  await pool.query(`
    UPDATE expense_shares
    SET extra_charge = (quantity - 1) * extra_unit_price
    WHERE quantity > 1
      AND extra_charge IS NULL
      AND extra_unit_price IS NOT NULL
  `)
  await pool.query('SELECT 1')
}
