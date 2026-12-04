import jwt from 'jsonwebtoken'
import { loadConfig } from '../config/env.js'

const { jwtSecret } = loadConfig()

export function authenticate(req, res, next) {
  const authorization = req.get('authorization') || ''
  try {
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
    req.user = jwt.verify(token, jwtSecret)
    next()
  } catch {
    res.status(401).json({ error: 'Please sign in again.' })
  }
}
