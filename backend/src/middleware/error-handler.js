import { unlink } from 'node:fs/promises'
import multer from 'multer'
import { HttpError } from '../utils/http-error.js'

export function notFound(_req, res) {
  res.status(404).json({ error: 'The requested route was not found.' })
}

export function errorHandler(error, req, res, _next) {
  if (req.file?.path) {
    unlink(req.file.path).catch((cleanupError) => {
      console.error('Could not remove rejected upload:', cleanupError)
    })
  }

  if (error instanceof multer.MulterError) {
    const message = error.code === 'LIMIT_FILE_SIZE'
      ? 'Photos must be smaller than 5 MB.'
      : 'The photo could not be uploaded.'
    return res.status(400).json({ error: message })
  }

  if (error.message?.startsWith('Please upload a ')) {
    return res.status(400).json({ error: error.message })
  }

  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message })
  }

  if (error.code === '23505') {
    return res.status(409).json({ error: 'That record already exists.' })
  }

  console.error(error)
  return res.status(500).json({ error: 'The server could not complete that request.' })
}
