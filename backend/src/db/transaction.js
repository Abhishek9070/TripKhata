import { pool } from './pool.js'

export async function withTransaction(operation) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await operation(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK').catch((rollbackError) => {
      console.error('Could not roll back database transaction:', rollbackError)
    })
    throw error
  } finally {
    client.release()
  }
}
