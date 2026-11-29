// AdminController: kelola master bahan dan akun pengguna.
// Semua route di sini sudah dilindungi authMiddleware + adminMiddleware (lihat adminRoutes.js).
import Ingredient from '../models/Ingredient.js'
import User from '../models/User.js'

// Validasi nama & kategori bahan. Mengembalikan pesan error, atau '' kalau valid.
function ingredientError(nama, kategori) {
  if (nama.length < 2 || nama.length > 100) return 'Nama bahan harus 2 sampai 100 karakter.'
  if (kategori.length < 1 || kategori.length > 50) return 'Kategori harus 1 sampai 50 karakter.'
  return ''
}

// Input harus string sungguhan (String({}) menghasilkan "[object Object]" yang lolos cek panjang)
const asText = (v) => (typeof v === 'string' ? v.trim() : '')
const kategoriDari = (v) => (v === undefined || v === null || v === '' ? 'Lainnya' : asText(v))

// Pastikan :id dari URL adalah angka (kalau bukan, query bisa error)
function idError(res, id) {
  if (Number.isInteger(id)) return false
  res.status(404).json({ message: 'Data tidak ditemukan.' })
  return true
}

// ---------- Master bahan ----------

// GET /api/admin/ingredients?q=
export async function listIngredients(req, res) {
  const keyword = String(req.query.q || '').trim().slice(0, 50)
  res.json({ ingredients: await Ingredient.listAll(keyword) })
}

// POST /api/admin/ingredients   body: { nama_bahan, kategori }
export async function createIngredient(req, res) {
  const nama = asText(req.body.nama_bahan)
  const kategori = kategoriDari(req.body.kategori)
  const error = ingredientError(nama, kategori)
  if (error) return res.status(400).json({ message: error })

  if (await Ingredient.findByName(nama)) {
    return res.status(409).json({ message: 'Bahan dengan nama itu sudah ada.' })
  }
  const id = await Ingredient.create(nama, kategori)
  res.status(201).json({ ingredient: await Ingredient.findById(id) })
}

// PUT /api/admin/ingredients/:id
export async function updateIngredient(req, res) {
  const id = Number(req.params.id)
  if (idError(res, id)) return
  const nama = asText(req.body.nama_bahan)
  const kategori = kategoriDari(req.body.kategori)
  const error = ingredientError(nama, kategori)
  if (error) return res.status(400).json({ message: error })

  if (!(await Ingredient.findById(id))) {
    return res.status(404).json({ message: 'Bahan tidak ditemukan.' })
  }
  const sama = await Ingredient.findByName(nama)
  if (sama && sama.ingredient_id !== id) {
    return res.status(409).json({ message: 'Bahan dengan nama itu sudah ada.' })
  }
  await Ingredient.update(id, nama, kategori)
  res.json({ ingredient: await Ingredient.findById(id) })
}

// DELETE /api/admin/ingredients/:id
export async function deleteIngredient(req, res) {
  const id = Number(req.params.id)
  if (idError(res, id)) return
  if (!(await Ingredient.findById(id))) {
    return res.status(404).json({ message: 'Bahan tidak ditemukan.' })
  }
  await Ingredient.remove(id)
  res.json({ message: 'Bahan dihapus.' })
}

// ---------- Akun pengguna ----------

// GET /api/admin/users
export async function listUsers(req, res) {
  res.json({ users: await User.listAll() })
}

// PATCH /api/admin/users/:id/status   body: { status: 'AKTIF' | 'NONAKTIF' }
export async function updateUserStatus(req, res) {
  const id = Number(req.params.id)
  if (idError(res, id)) return
  const { status } = req.body

  if (!['AKTIF', 'NONAKTIF'].includes(status)) {
    return res.status(400).json({ message: 'Status harus AKTIF atau NONAKTIF.' })
  }
  const target = await User.findById(id)
  if (!target) return res.status(404).json({ message: 'Pengguna tidak ditemukan.' })

  // Admin tidak boleh menonaktifkan dirinya sendiri (nanti tidak ada yang bisa login sebagai admin)
  if (id === req.user.user_id && status === 'NONAKTIF') {
    return res.status(400).json({ message: 'Anda tidak bisa menonaktifkan akun Anda sendiri.' })
  }
  await User.updateStatus(id, status)
  res.json({ user: await User.findById(id) })
}
