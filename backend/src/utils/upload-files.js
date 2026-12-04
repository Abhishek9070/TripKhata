import { unlink } from 'node:fs/promises'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { loadConfig } from '../config/env.js'
import { uploadDirectory } from '../middleware/upload.js'

const STORAGE_URL_PREFIX = 'storage://'
const SIGNED_URL_TTL_SECONDS = 60 * 60
let storageClient

function getStorageClient() {
  const { supabaseUrl, supabaseServiceRoleKey } = loadConfig()
  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error('Supabase Storage requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.')
  }
  storageClient ||= createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  return storageClient
}

function getObjectPath(imageUrl) {
  const objectPath = imageUrl.slice(STORAGE_URL_PREFIX.length)
  if (!objectPath.startsWith('expenses/') || objectPath.includes('..')) {
    throw new Error('The saved expense photo path is invalid.')
  }
  return objectPath
}

export async function uploadExpensePhoto(file) {
  const config = loadConfig()
  if (config.imageStorage === 'local') return `/uploads/${file.filename}`

  const extension = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
  }[file.mimetype]
  if (!extension || !file.buffer) {
    throw new Error('The uploaded photo is not available for Supabase Storage.')
  }

  const objectPath = `expenses/${randomBytes(16).toString('hex')}${extension}`
  const { error } = await getStorageClient()
    .storage
    .from(config.supabaseStorageBucket)
    .upload(objectPath, file.buffer, { contentType: file.mimetype, upsert: false })
  if (error) throw new Error(`Could not upload the expense photo to Supabase Storage: ${error.message}`)

  return `${STORAGE_URL_PREFIX}${objectPath}`
}

export async function resolveExpensePhotoUrls(imageUrls) {
  const config = loadConfig()
  for (const imageUrl of imageUrls) {
    if (imageUrl?.startsWith('/uploads/') && config.imageStorage === 'supabase') {
      throw new Error('A local expense photo still needs migration. Run "npm run migrate:photos" before deployment.')
    }
  }

  const objectPaths = imageUrls
    .filter((imageUrl) => imageUrl?.startsWith(STORAGE_URL_PREFIX))
    .map(getObjectPath)
  if (!objectPaths.length) return imageUrls

  const { data, error } = await getStorageClient()
    .storage
    .from(config.supabaseStorageBucket)
    .createSignedUrls(objectPaths, SIGNED_URL_TTL_SECONDS)
  if (error) throw new Error(`Could not create private photo links: ${error.message}`)
  const signedUrls = new Map(data.map((item) => [item.path, item.signedUrl]))

  return imageUrls.map((imageUrl) => {
    if (!imageUrl?.startsWith(STORAGE_URL_PREFIX)) return imageUrl
    const signedUrl = signedUrls.get(getObjectPath(imageUrl))
    if (!signedUrl) throw new Error('Supabase Storage did not return a signed link for an expense photo.')
    return signedUrl
  })
}

export async function removeExpensePhoto(imageUrl) {
  if (imageUrl?.startsWith(STORAGE_URL_PREFIX)) {
    const { supabaseStorageBucket } = loadConfig()
    const { error } = await getStorageClient()
      .storage
      .from(supabaseStorageBucket)
      .remove([getObjectPath(imageUrl)])
    if (error) throw new Error(`Could not remove the expense photo from Supabase Storage: ${error.message}`)
    return
  }
  if (!imageUrl?.startsWith('/uploads/')) return

  const filePath = path.join(uploadDirectory, path.basename(imageUrl))
  try {
    await unlink(filePath)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}

