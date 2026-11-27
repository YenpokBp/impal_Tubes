// IngredientController: autocomplete bahan untuk pengguna biasa.
import Ingredient from '../models/Ingredient.js'

// GET /api/ingredients?q=tel
export async function searchIngredients(req, res) {
  const keyword = String(req.query.q || '').trim().slice(0, 50)
  if (!keyword) return res.json({ ingredients: [] })
  res.json({ ingredients: await Ingredient.search(keyword) })
}
