import dotenv from 'dotenv'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(scriptDirectory, '..', '.env') })

async function migrateLocalPhotos() {
  const { loadConfig } = await import('../src/config/env.js')
  if (loadConfig().imageStorage !== 'supabase') {
    throw new Error('Set IMAGE_STORAGE=supabase in backend/.env before migrating photos.')
  }

  const [{ pool, query }, { uploadExpensePhoto, removeExpensePhoto }, { uploadDirectory }] = await Promise.all([
    import('../src/db/pool.js'),
    import('../src/utils/upload-files.js'),
    import('../src/middleware/upload.js'),
  ])

  try {
    const expenses = await query(`
      SELECT id, image_url AS "imageUrl"
      FROM expenses
      WHERE image_url LIKE '/uploads/%'
      ORDER BY id
    `)
    const missingFiles = []
    let migratedCount = 0

    for (const expense of expenses.rows) {
      const filename = path.basename(expense.imageUrl)
      const filePath = path.join(uploadDirectory, filename)
      let buffer
      try {
        buffer = await readFile(filePath)
      } catch (error) {
        if (error.code === 'ENOENT') {
          missingFiles.push(`${expense.id}: ${filename}`)
          continue
        }
        throw error
      }

      const mimetype = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.gif': 'image/gif',
      }[path.extname(filename).toLowerCase()]
      if (!mimetype) throw new Error(`Unsupported photo format for expense ${expense.id}: ${filename}`)

      const newImageUrl = await uploadExpensePhoto({ buffer, mimetype })
      try {
        const result = await query(
          'UPDATE expenses SET image_url = $1 WHERE id = $2 AND image_url = $3',
          [newImageUrl, expense.id, expense.imageUrl],
        )
        if (result.rowCount !== 1) {
          throw new Error(`Expense ${expense.id} changed during photo migration; no database row was updated.`)
        }
      } catch (error) {
        await removeExpensePhoto(newImageUrl).catch((cleanupError) => {
          console.error(`Could not clean up the migrated photo for expense ${expense.id}:`, cleanupError)
        })
        throw error
      }
      migratedCount += 1
      console.log(`Migrated photo for expense ${expense.id}.`)
    }

    console.log(`Photo migration finished: ${migratedCount} migrated, ${missingFiles.length} local files missing.`)
    if (missingFiles.length) {
      console.error('Restore these files to backend/uploads and rerun the migration:', missingFiles.join(', '))
      process.exitCode = 1
    }
  } finally {
    await pool.end()
  }
}

migrateLocalPhotos().catch((error) => {
  console.error('Photo migration failed:', error)
  process.exitCode = 1
})
