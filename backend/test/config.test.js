import test from 'node:test'
import assert from 'node:assert/strict'
import { loadConfig } from '../src/config/env.js'

const configKeys = [
  'DATABASE_URL',
  'JWT_SECRET',
  'PORT',
  'NODE_ENV',
  'IMAGE_STORAGE',
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'SUPABASE_STORAGE_BUCKET',
]

function withConfigEnvironment(values, callback) {
  const previous = Object.fromEntries(configKeys.map((key) => [key, process.env[key]]))
  for (const key of configKeys) {
    if (values[key] === undefined) delete process.env[key]
    else process.env[key] = values[key]
  }
  process.env.DATABASE_URL = 'postgresql://localhost/tripkhata'
  process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-validation'

  try {
    return callback()
  } finally {
    for (const key of configKeys) {
      if (previous[key] === undefined) delete process.env[key]
      else process.env[key] = previous[key]
    }
  }
}

test('uses local photo storage by default outside production', () => {
  withConfigEnvironment({}, () => {
    assert.equal(loadConfig().imageStorage, 'local')
  })
})

test('requires backend Supabase credentials when production storage is selected', () => {
  withConfigEnvironment({ IMAGE_STORAGE: 'supabase', NODE_ENV: 'production' }, () => {
    assert.throws(
      () => loadConfig(),
      /Missing required Supabase Storage settings: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY/,
    )
  })
})

test('uses the configured private bucket for Supabase photo storage', () => {
  withConfigEnvironment({
    IMAGE_STORAGE: 'supabase',
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
  }, () => {
    const config = loadConfig()
    assert.equal(config.imageStorage, 'supabase')
    assert.equal(config.supabaseStorageBucket, 'tripkhata-expenses')
  })
})
