export function loadConfig() {
  const databaseUrl = process.env.DATABASE_URL?.trim()
  const jwtSecret = process.env.JWT_SECRET?.trim()
  const missing = [
    !databaseUrl && 'DATABASE_URL',
    !jwtSecret && 'JWT_SECRET',
  ].filter(Boolean)
  if (missing.length) {
    throw new Error(`Missing required settings: ${missing.join(', ')}. Copy backend/.env.example to backend/.env and fill them in.`)
  }

  const port = Number(process.env.PORT || 3001)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid TCP port.')
  }
  if (jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long.')
  }

  const imageStorage = (process.env.IMAGE_STORAGE
    || (process.env.NODE_ENV === 'production' ? 'supabase' : 'local')).trim()
  if (!['local', 'supabase'].includes(imageStorage)) {
    throw new Error('IMAGE_STORAGE must be either "local" or "supabase".')
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim()
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  const supabaseStorageBucket = (process.env.SUPABASE_STORAGE_BUCKET || 'tripkhata-expenses').trim()
  if (imageStorage === 'supabase') {
    const missingStorageSettings = [
      !supabaseUrl && 'SUPABASE_URL',
      !supabaseServiceRoleKey && 'SUPABASE_SERVICE_ROLE_KEY',
    ].filter(Boolean)
    if (missingStorageSettings.length) {
      throw new Error(`Missing required Supabase Storage settings: ${missingStorageSettings.join(', ')}.`)
    }
  }

  return {
    databaseUrl,
    jwtSecret,
    port,
    imageStorage,
    supabaseUrl,
    supabaseServiceRoleKey,
    supabaseStorageBucket,
    allowedOrigins: (process.env.FRONTEND_ORIGIN || '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  }
}
