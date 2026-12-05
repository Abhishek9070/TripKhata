import { Router } from 'express'
import { login, register, updateProfile } from '../controllers/auth-controller.js'
import { authenticate } from '../middleware/authenticate.js'

const router = Router()

router.post('/register', register)
router.post('/login', login)
router.patch('/profile', authenticate, updateProfile)

export default router
