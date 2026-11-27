// Model Recipe: resep milik pengguna (riwayat).
// Satu resep tersebar di 4 tabel: recipes, recipe_ingredients, recipe_instructions, recipe_filters.
// Semua query "ambil / hapus" selalu memakai user_id, jadi pengguna
// tidak mungkin menyentuh resep milik orang lain.
import db from '../config/database.js'

const Recipe = {
  // Simpan resep lengkap. Memakai TRANSACTION: kalau salah satu INSERT gagal,
  // semuanya dibatalkan (tidak ada resep setengah tersimpan).
  async create(userId, recipe, filters) {
    const conn = await db.getConnection()
    try {
      await conn.beginTransaction()

      const [result] = await conn.query(
        `INSERT INTO recipes
           (user_id, title, prep_time_minutes, servings, calories, protein, carbs, fat, disclaimer_text)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, recipe.title, recipe.prep_time_minutes, recipe.servings,
          recipe.nutrition.calories, recipe.nutrition.protein, recipe.nutrition.carbs, recipe.nutrition.fat,
          recipe.disclaimer_text],
      )
      const recipeId = result.insertId

      for (const item of recipe.ingredients) {
        await conn.query(
          'INSERT INTO recipe_ingredients (recipe_id, ingredient_name, category) VALUES (?, ?, ?)',
          [recipeId, item.name, item.category],
        )
      }
      for (let i = 0; i < recipe.steps.length; i++) {
        await conn.query(
          'INSERT INTO recipe_instructions (recipe_id, step_number, instruction_text) VALUES (?, ?, ?)',
          [recipeId, i + 1, recipe.steps[i]],
        )
      }
      await conn.query(
        'INSERT INTO recipe_filters (recipe_id, max_cooking_time, diet_type, allergies) VALUES (?, ?, ?, ?)',
        [recipeId, null, filters.diet, filters.allergies.join(',')],
      )

      await conn.commit()
      return recipeId
    } catch (err) {
      await conn.rollback()
      throw err
    } finally {
      conn.release() // kembalikan koneksi ke pool
    }
  },

  // Daftar riwayat (ringkas, tanpa bahan & langkah). Terbaru di atas.
  async listByUser(userId) {
    const [rows] = await db.query(
      `SELECT recipe_id AS id, title, prep_time_minutes, servings, calories, created_at
       FROM recipes WHERE user_id = ? ORDER BY created_at DESC, recipe_id DESC`,
      [userId],
    )
    return rows
  },

  // Detail lengkap satu resep. Mengembalikan null kalau resep tidak ada
  // ATAU bukan milik user ini.
  async findByIdForUser(recipeId, userId) {
    const [rows] = await db.query(
      `SELECT recipe_id AS id, title, prep_time_minutes, servings, calories, protein, carbs, fat,
              disclaimer_text, created_at
       FROM recipes WHERE recipe_id = ? AND user_id = ?`,
      [recipeId, userId],
    )
    const recipe = rows[0]
    if (!recipe) return null

    const [ingredients] = await db.query(
      'SELECT ingredient_name AS name, category FROM recipe_ingredients WHERE recipe_id = ? ORDER BY ingredient_id',
      [recipeId],
    )
    const [steps] = await db.query(
      'SELECT instruction_text FROM recipe_instructions WHERE recipe_id = ? ORDER BY step_number',
      [recipeId],
    )
    recipe.ingredients = ingredients
    recipe.steps = steps.map((s) => s.instruction_text)
    return recipe
  },

  // Hapus resep milik user. Tabel anak ikut terhapus (ON DELETE CASCADE).
  // Mengembalikan true kalau ada baris yang terhapus.
  async deleteForUser(recipeId, userId) {
    const [result] = await db.query('DELETE FROM recipes WHERE recipe_id = ? AND user_id = ?', [recipeId, userId])
    return result.affectedRows > 0
  },
}

export default Recipe
