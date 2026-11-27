import { Router } from 'express'
import { register, login, loginWithGoogle, me } from '../controllers/AuthController.js'
import authMiddleware from '../middlewares/authMiddleware.js'

const router = Router()

router.post('/register', register)
router.post('/login', login)
router.post('/google', loginWithGoogle)
router.get('/me', authMiddleware, me) // hanya untuk yang sudah login

export default router
