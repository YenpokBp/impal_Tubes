// Model Preference: diet & alergi pengguna (tabel `preferences`).
// Di database, alergi disimpan sebagai teks "Kacang,Seafood".
// Di model ini kita ubah dari/ke array supaya controller & frontend mudah memakainya.
import db from '../config/database.js'

const Preference = {
  async getByUserId(userId) {
    const [rows] = await db.query('SELECT diet_type, allergies FROM preferences WHERE user_id = ?', [userId])
    if (!rows[0]) return { diet_type: 'Tidak ada', allergies: [] } // belum pernah mengatur
    const teks = rows[0].allergies
    return { diet_type: rows[0].diet_type, allergies: teks ? teks.split(',') : [] }
  },

  // Simpan (buat baru kalau belum ada, perbarui kalau sudah ada).
  async save(userId, dietType, allergies) {
    await db.query(
      `INSERT INTO preferences (user_id, diet_type, allergies) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE diet_type = VALUES(diet_type), allergies = VALUES(allergies)`,
      [userId, dietType, allergies.join(',')],
    )
  },
}

export default Preference
