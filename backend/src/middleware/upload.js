import multer from 'multer'
import { randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadConfig } from '../config/env.js'

const currentDirectory = path.dirname(fileURLToPath(import.meta.url))
export const uploadDirectory = path.resolve(currentDirectory, '..', '..', 'uploads')
mkdirSync(uploadDirectory, { recursive: true })

const imageExtensions = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
}

const diskStorage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDirectory),
  filename: (_req, file, callback) => {
    callback(null, `${randomBytes(16).toString('hex')}${imageExtensions[file.mimetype]}`)
  },
})

const storage = loadConfig().imageStorage === 'supabase'
  ? multer.memoryStorage()
  : diskStorage

export const uploadPhoto = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (imageExtensions[file.mimetype]) callback(null, true)
    else callback(new Error('Please upload a JPG, PNG, WEBP or GIF image.'))
  },
})
