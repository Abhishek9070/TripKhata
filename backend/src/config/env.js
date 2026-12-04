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

  return {
    databaseUrl,
    jwtSecret,
    port,
    allowedOrigins: (process.env.FRONTEND_ORIGIN || '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  }
}
