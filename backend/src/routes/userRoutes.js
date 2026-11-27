import { Router } from 'express'
import { getProfile, updateProfile } from '../controllers/UserController.js'
import authMiddleware from '../middlewares/authMiddleware.js'

const router = Router()

router.use(authMiddleware) // semua route di file ini wajib login

router.get('/me', getProfile)
router.put('/me', updateProfile)

export default router
