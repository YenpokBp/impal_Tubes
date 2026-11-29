import { Router } from 'express'
import { register, login, loginWithGoogle, me } from '../controllers/AuthController.js'
import authMiddleware from '../middlewares/authMiddleware.js'
import { loginLimiter } from '../middlewares/rateLimiter.js'

const router = Router()

router.post('/register', register)
router.post('/login', loginLimiter, login)
router.post('/google', loginLimiter, loginWithGoogle)
router.get('/me', authMiddleware, me) // hanya untuk yang sudah login

export default router
