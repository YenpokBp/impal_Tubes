import { Router } from 'express'
import { searchIngredients } from '../controllers/IngredientController.js'
import authMiddleware from '../middlewares/authMiddleware.js'

const router = Router()

router.get('/', authMiddleware, searchIngredients)

export default router
