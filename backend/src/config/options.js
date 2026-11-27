// Pilihan diet dan alergi yang diperbolehkan.
// Harus sama dengan pilihan di frontend (frontend/src/data/options.js).
// Dipakai untuk validasi, sekaligus mencegah teks sembarangan masuk ke prompt AI.
export const DIET_OPTIONS = [
  'Tidak ada', 'Vegetarian', 'Keto', 'Rendah Karbohidrat', 'Tinggi Protein', 'Rendah Lemak',
]
export const ALLERGY_OPTIONS = ['Kacang', 'Seafood', 'Susu/Laktosa', 'Telur', 'Gluten']
