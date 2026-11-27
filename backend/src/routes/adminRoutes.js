import { Router } from 'express'
import {
  listIngredients, createIngredient, updateIngredient, deleteIngredient,
  listUsers, updateUserStatus,
} from '../controllers/AdminController.js'
import authMiddleware from '../middlewares/authMiddleware.js'
import adminMiddleware from '../middlewares/adminMiddleware.js'

const router = Router()

// Urutan penting: cek login dulu, baru cek role Admin.
// Dipasang di router.use sehingga SEMUA route Admin otomatis terlindungi.
router.use(authMiddleware, adminMiddleware)

router.get('/ingredients', listIngredients)
router.post('/ingredients', createIngredient)
router.put('/ingredients/:id', updateIngredient)
router.delete('/ingredients/:id', deleteIngredient)

router.get('/users', listUsers)
router.patch('/users/:id/status', updateUserStatus)

export default router
