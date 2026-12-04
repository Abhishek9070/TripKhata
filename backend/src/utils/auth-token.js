import jwt from 'jsonwebtoken'
import { loadConfig } from '../config/env.js'

export function createAuthToken(user) {
  const { jwtSecret } = loadConfig()
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email },
    jwtSecret,
    { expiresIn: '14d' },
  )
}
