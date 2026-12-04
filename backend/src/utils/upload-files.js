import { unlink } from 'node:fs/promises'
import path from 'node:path'
import { uploadDirectory } from '../middleware/upload.js'

export async function removeUploadedFile(imageUrl) {
  if (!imageUrl?.startsWith('/uploads/')) return

  const filePath = path.join(uploadDirectory, path.basename(imageUrl))
  try {
    await unlink(filePath)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}
