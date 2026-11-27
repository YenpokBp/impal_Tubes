// RecipeController: generate resep dengan AI + riwayat resep pengguna.
import Recipe from '../models/Recipe.js'
import Preference from '../models/Preference.js'
import Ingredient from '../models/Ingredient.js'
import { generateRecipeWithCloudflare } from '../services/cloudflareService.js'
import { DIET_OPTIONS, ALLERGY_OPTIONS } from '../config/options.js'

// FR-07: disclaimer wajib tampil di setiap hasil resep
const DISCLAIMER =
  'Estimasi nutrisi dan informasi alergi dihasilkan oleh AI dan bersifat perkiraan, bukan saran medis.'

// POST /api/recipes/generate
// body: { ingredients: ["Telur Ayam", ...], diet?: "Keto", allergies?: ["Kacang"] }
// Kalau diet/allergies tidak dikirim, dipakai preferensi dari profil pengguna.
export async function generateRecipe(req, res) {
  const userId = req.user.user_id

  // 1) Validasi daftar bahan
  const { ingredients } = req.body
  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    return res.status(400).json({ message: 'Minimal masukkan 1 bahan makanan.' })
  }
  if (ingredients.length > 20) {
    return res.status(400).json({ message: 'Maksimal 20 bahan sekali generate.' })
  }
  if (!ingredients.every((i) => typeof i === 'string' && i.trim() && i.length <= 100)) {
    return res.status(400).json({ message: 'Daftar bahan tidak valid.' })
  }
  const requested = [...new Set(ingredients.map((i) => i.trim()))]

  // Setiap bahan harus ada di master data (mencegah typo, dan mencegah teks
  // sembarangan masuk ke prompt AI).
  const found = await Ingredient.findExistingNames(requested)
  const foundLower = found.map((n) => n.toLowerCase())
  const missing = requested.filter((n) => !foundLower.includes(n.toLowerCase()))
  if (missing.length > 0) {
    return res.status(400).json({ message: `Bahan tidak ada di master data: ${missing.join(', ')}.` })
  }

  // 2) Tentukan diet & alergi: dari request kalau ada, kalau tidak dari profil
  const profile = await Preference.getByUserId(userId)
  const diet = req.body.diet === undefined ? profile.diet_type : req.body.diet
  const allergies = req.body.allergies === undefined ? profile.allergies : req.body.allergies

  if (!DIET_OPTIONS.includes(diet)) {
    return res.status(400).json({ message: 'Pilihan diet tidak valid.' })
  }
  if (!Array.isArray(allergies) || !allergies.every((a) => ALLERGY_OPTIONS.includes(a))) {
    return res.status(400).json({ message: 'Pilihan alergi tidak valid.' })
  }

  // 3) Minta AI membuat resep (sudah divalidasi bentuk JSON-nya di dalam fungsi ini).
  //    Kalau gagal, fungsi melempar error dengan pesan jelas -> ditangani app.js
  const recipe = await generateRecipeWithCloudflare({ ingredients: found, diet, allergies })
  recipe.disclaimer_text = DISCLAIMER

  // 4) Simpan ke riwayat lalu kirim resep lengkap ke frontend
  const recipeId = await Recipe.create(userId, recipe, { diet, allergies })
  res.status(201).json({ recipe: await Recipe.findByIdForUser(recipeId, userId) })
}

// GET /api/recipes : riwayat milik user yang sedang login
export async function listRecipes(req, res) {
  res.json({ recipes: await Recipe.listByUser(req.user.user_id) })
}

// GET /api/recipes/:id
export async function getRecipe(req, res) {
  const id = Number(req.params.id)
  const recipe = Number.isInteger(id) ? await Recipe.findByIdForUser(id, req.user.user_id) : null
  // Resep milik orang lain juga dijawab 404 (bukan 403), supaya orang tidak bisa menebak id yang ada
  if (!recipe) return res.status(404).json({ message: 'Resep tidak ditemukan.' })
  res.json({ recipe })
}

// DELETE /api/recipes/:id
export async function deleteRecipe(req, res) {
  const id = Number(req.params.id)
  const terhapus = Number.isInteger(id) && (await Recipe.deleteForUser(id, req.user.user_id))
  if (!terhapus) return res.status(404).json({ message: 'Resep tidak ditemukan.' })
  res.json({ message: 'Resep dihapus dari riwayat.' })
}
