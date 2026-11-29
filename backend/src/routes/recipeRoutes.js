import { Router } from 'express'
import { generateRecipe, listRecipes, getRecipe, deleteRecipe } from '../controllers/RecipeController.js'
import authMiddleware from '../middlewares/authMiddleware.js'
import { generateLimiter } from '../middlewares/rateLimiter.js'

const router = Router()

router.use(authMiddleware) // semua route resep wajib login

router.post('/generate', generateLimiter, generateRecipe) // dibatasi: tiap generate memakai kuota AI
router.get('/', listRecipes)
router.get('/:id', getRecipe)
router.delete('/:id', deleteRecipe)

export default router
