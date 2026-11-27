// geminiService: semua urusan dengan Layanan AI Eksternal (Google Gemini) ada di sini:
//   1. menyusun prompt
//   2. memanggil Gemini lewat REST API (API key hanya ada di server)
//   3. memvalidasi JSON yang dikembalikan AI
// File ini dipisah dari RecipeController supaya controller tetap pendek.

const TIMEOUT_MS = 30000 // batas tunggu 30 detik (NFR-04: tidak boleh bikin aplikasi hang)

// Error yang membawa kode status HTTP; ditangkap oleh error handler di app.js
function aiError(status, message) {
  const err = new Error(message)
  err.status = status
  return err
}

const PESAN_GAGAL_TERHUBUNG = 'Gagal terhubung ke Layanan AI. Silakan coba beberapa saat lagi.'
const PESAN_FORMAT_SALAH = 'Layanan AI mengembalikan resep dengan format yang tidak valid. Silakan coba lagi.'

// ---------- 1. Prompt ----------
function buildPrompt({ ingredients, diet, allergies }) {
  const alergiTeks = allergies.length ? allergies.join(', ') : 'tidak ada'
  return `Kamu adalah koki yang ahli membuat resep dari bahan sisa di kulkas.
Buat SATU resep masakan dalam Bahasa Indonesia.

Bahan yang tersedia: ${ingredients.join(', ')}
Preferensi diet: ${diet}
Alergi pengguna (DILARANG memakai bahan ini maupun turunannya): ${alergiTeks}

Aturan:
- Gunakan terutama bahan yang tersedia. Boleh menambah bahan dapur umum (garam, minyak, bumbu).
- Bahan dari daftar tersedia diberi category "MAIN". Bahan dapur tambahan diberi category "PANTRY".
- Nutrisi adalah perkiraan PER PORSI: calories dalam kkal, protein/carbs/fat dalam gram. Isi dengan angka saja.
- Langkah memasak berupa daftar kalimat singkat dan berurutan.

Balas HANYA dengan JSON (tanpa teks lain, tanpa markdown) dengan bentuk persis seperti ini:
{
  "title": "nama masakan",
  "prep_time_minutes": 20,
  "servings": 2,
  "nutrition": { "calories": 300, "protein": 15, "carbs": 30, "fat": 10 },
  "ingredients": [ { "name": "Telur Ayam", "category": "MAIN" }, { "name": "Garam", "category": "PANTRY" } ],
  "steps": ["Langkah pertama.", "Langkah kedua."]
}`
}

// ---------- 3. Validasi JSON dari AI (NFR-05) ----------
const isText = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max
const isNumber = (v, max) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max

// Memeriksa bentuk JSON dari AI. Mengembalikan resep yang sudah "bersih",
// atau null kalau bentuknya salah. Sengaja ditulis manual agar mudah dibaca.
export function validateRecipe(data) {
  if (!data || typeof data !== 'object') return null
  const n = data.nutrition

  if (!isText(data.title, 255)) return null
  if (!isNumber(data.prep_time_minutes, 1440)) return null
  if (!Number.isInteger(data.servings) || data.servings < 1 || data.servings > 100) return null
  if (!n || !isNumber(n.calories, 10000) || !isNumber(n.protein, 1000)
    || !isNumber(n.carbs, 1000) || !isNumber(n.fat, 1000)) return null

  if (!Array.isArray(data.ingredients) || data.ingredients.length < 1 || data.ingredients.length > 60) return null
  for (const item of data.ingredients) {
    if (!item || !isText(item.name, 255) || !['MAIN', 'PANTRY'].includes(item.category)) return null
  }
  if (!Array.isArray(data.steps) || data.steps.length < 1 || data.steps.length > 40) return null
  if (!data.steps.every((s) => isText(s, 2000))) return null

  return {
    title: data.title.trim(),
    prep_time_minutes: Math.round(data.prep_time_minutes),
    servings: data.servings,
    nutrition: { calories: n.calories, protein: n.protein, carbs: n.carbs, fat: n.fat },
    ingredients: data.ingredients.map((i) => ({ name: i.name.trim(), category: i.category })),
    steps: data.steps.map((s) => s.trim()),
  }
}

// ---------- 2. Memanggil Gemini ----------
export async function generateRecipeWithGemini({ ingredients, diet, allergies }) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw aiError(503, 'Layanan AI belum dikonfigurasi di server (GEMINI_API_KEY kosong). Hubungi admin.')
  }
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  const baseUrl = process.env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com/v1beta'

  let response
  try {
    response = await fetch(`${baseUrl}/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey }, // API key hanya di header server
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildPrompt({ ingredients, diet, allergies }) }] }],
        generationConfig: { responseMimeType: 'application/json' }, // minta Gemini membalas JSON
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (err) {
    console.error('Gagal memanggil Gemini:', err.name, err.message)
    throw aiError(502, PESAN_GAGAL_TERHUBUNG) // termasuk timeout
  }

  if (!response.ok) {
    console.error('Gemini membalas error HTTP', response.status, (await response.text()).slice(0, 300))
    throw aiError(502, PESAN_GAGAL_TERHUBUNG)
  }

  // Ambil teks jawaban AI lalu ubah menjadi object JavaScript
  let text
  try {
    const body = await response.json()
    text = body.candidates[0].content.parts[0].text
  } catch {
    throw aiError(502, PESAN_FORMAT_SALAH)
  }

  // Jaga-jaga kalau AI tetap membungkus jawaban dengan ```json ... ```
  text = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()

  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw aiError(502, PESAN_FORMAT_SALAH)
  }

  const recipe = validateRecipe(data)
  if (!recipe) throw aiError(502, PESAN_FORMAT_SALAH)
  return recipe
}
