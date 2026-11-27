// UserController: profil pengguna (nama + preferensi diet & alergi).
import User from '../models/User.js'
import Preference from '../models/Preference.js'
import { DIET_OPTIONS, ALLERGY_OPTIONS } from '../config/options.js'

// GET /api/users/me
export async function getProfile(req, res) {
  const preferences = await Preference.getByUserId(req.user.user_id)
  res.json({ user: req.user, preferences })
}

// PUT /api/users/me   body: { nama, diet_type, allergies: [...] }
export async function updateProfile(req, res) {
  const nama = String(req.body.nama || '').trim()
  const { diet_type: dietType, allergies } = req.body

  if (nama.length < 2 || nama.length > 100) {
    return res.status(400).json({ message: 'Nama harus 2 sampai 100 karakter.' })
  }
  if (!DIET_OPTIONS.includes(dietType)) {
    return res.status(400).json({ message: 'Pilihan diet tidak valid.' })
  }
  if (!Array.isArray(allergies) || !allergies.every((a) => ALLERGY_OPTIONS.includes(a))) {
    return res.status(400).json({ message: 'Pilihan alergi tidak valid.' })
  }

  await User.updateNama(req.user.user_id, nama)
  await Preference.save(req.user.user_id, dietType, [...new Set(allergies)])

  res.json({
    user: await User.findById(req.user.user_id),
    preferences: await Preference.getByUserId(req.user.user_id),
  })
}
