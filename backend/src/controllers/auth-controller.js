import bcrypt from 'bcryptjs'
import { query, get } from '../db/pool.js'
import { asyncHandler } from '../utils/async-handler.js'
import { createAuthToken } from '../utils/auth-token.js'
import { HttpError } from '../utils/http-error.js'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const register = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim()
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')

  if (name.length < 2 || name.length > 60 || email.length > 254 || !emailPattern.test(email) || password.length < 8 || password.length > 128) {
    throw new HttpError(400, 'Enter a name, valid email and password of at least 8 characters.')
  }

  let result
  try {
    result = await query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
      [name, email, await bcrypt.hash(password, 12)],
    )
  } catch (error) {
    if (error.code === '23505') throw new HttpError(409, 'An account with that email already exists.')
    throw error
  }

  const user = { id: result.rows[0].id, name, email }
  res.status(201).json({ user, token: createAuthToken(user) })
})

export const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')
  const record = await get(
    'SELECT id, name, email, password_hash FROM users WHERE email = $1',
    [email],
  )

  if (!record || !(await bcrypt.compare(password, record.password_hash))) {
    throw new HttpError(401, 'Email or password is not correct.')
  }

  const user = { id: record.id, name: record.name, email: record.email }
  res.json({ user, token: createAuthToken(user) })
})

export const updateProfile = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim()
  const email = String(req.body.email || '').trim().toLowerCase()

  if (name.length < 2 || name.length > 60 || email.length > 254 || !emailPattern.test(email)) {
    throw new HttpError(400, 'Enter a name and a valid email address.')
  }

  let result
  try {
    result = await query(
      'UPDATE users SET name = $1, email = $2 WHERE id = $3 RETURNING id',
      [name, email, req.user.id],
    )
  } catch (error) {
    if (error.code === '23505') throw new HttpError(409, 'An account with that email already exists.')
    throw error
  }

  if (!result.rowCount) throw new HttpError(404, 'This account no longer exists.')

  const user = { id: req.user.id, name, email }
  res.json({ user, token: createAuthToken(user) })
})
