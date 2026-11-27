// Model Ingredient: master data bahan makanan (tabel `ingredients`).
import db from '../config/database.js'

const Ingredient = {
  // Autocomplete: cari nama yang mengandung kata kunci. Maksimal 8 hasil.
  async search(keyword) {
    const [rows] = await db.query(
      'SELECT nama_bahan FROM ingredients WHERE nama_bahan LIKE ? ORDER BY nama_bahan LIMIT 8',
      [`%${keyword}%`],
    )
    return rows.map((r) => r.nama_bahan)
  },

  // Dari daftar nama, kembalikan nama-nama yang BENAR-BENAR ada di master data.
  async findExistingNames(names) {
    if (names.length === 0) return []
    const [rows] = await db.query('SELECT nama_bahan FROM ingredients WHERE nama_bahan IN (?)', [names])
    return rows.map((r) => r.nama_bahan)
  },

  // ----- untuk Admin -----
  async listAll(keyword = '') {
    const [rows] = await db.query(
      'SELECT ingredient_id, nama_bahan, kategori FROM ingredients WHERE nama_bahan LIKE ? ORDER BY nama_bahan',
      [`%${keyword}%`],
    )
    return rows
  },

  async findById(id) {
    const [rows] = await db.query('SELECT ingredient_id, nama_bahan, kategori FROM ingredients WHERE ingredient_id = ?', [id])
    return rows[0] || null
  },

  async findByName(nama) {
    const [rows] = await db.query('SELECT ingredient_id FROM ingredients WHERE nama_bahan = ?', [nama])
    return rows[0] || null
  },

  async create(nama, kategori) {
    const [result] = await db.query('INSERT INTO ingredients (nama_bahan, kategori) VALUES (?, ?)', [nama, kategori])
    return result.insertId
  },

  async update(id, nama, kategori) {
    await db.query('UPDATE ingredients SET nama_bahan = ?, kategori = ? WHERE ingredient_id = ?', [nama, kategori, id])
  },

  async remove(id) {
    await db.query('DELETE FROM ingredients WHERE ingredient_id = ?', [id])
  },
}

export default Ingredient
