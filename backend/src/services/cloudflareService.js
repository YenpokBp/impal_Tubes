// cloudflareService: semua urusan dengan Cloudflare Workers AI ada di sini:
//   1. menyusun prompt resep
//   2. memanggil model Llama melalui endpoint OpenAI-compatible Cloudflare
//   3. memvalidasi JSON yang dikembalikan AI
// API token hanya digunakan di backend dan tidak pernah dikirim ke frontend.

const TIMEOUT_MS = 60000 // Llama 70B bisa membutuhkan waktu lebih lama dari model kecil.
const DEFAULT_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'

function aiError(status, message) {
  const err = new Error(message)
  err.status = status
  return err
}

const PESAN_GAGAL_TERHUBUNG = 'Gagal terhubung ke Layanan AI. Silakan coba beberapa saat lagi.'
const PESAN_FORMAT_SALAH = 'Layanan AI mengembalikan resep dengan format yang tidak valid. Silakan coba lagi.'

function buildPrompt({ ingredients, diet, allergies }) {
  const alergiTeks = allergies.length ? allergies.join(', ') : 'tidak ada'
  return `Buat SATU resep masakan dalam Bahasa Indonesia berdasarkan informasi berikut.

Bahan yang tersedia: ${ingredients.join(', ')}
Preferensi diet: ${diet}
Alergi pengguna (DILARANG memakai bahan ini maupun turunannya): ${alergiTeks}

Aturan:
- Gunakan terutama bahan yang tersedia. Boleh menambah bahan dapur umum (garam, minyak, bumbu).
- Bahan dari daftar tersedia diberi category "MAIN". Bahan dapur tambahan diberi category "PANTRY".
- Jangan memasukkan bahan yang mengandung alergen pengguna, termasuk turunannya.
- Nutrisi adalah perkiraan PER PORSI: calories dalam kkal, protein/carbs/fat dalam gram. Isi dengan angka saja.
- Langkah memasak berupa daftar kalimat singkat dan berurutan.
- Pastikan resep sesuai preferensi diet pengguna.
- Kembalikan hanya data resep sesuai JSON Schema yang diberikan. Jangan menambahkan markdown atau penjelasan.`
}

const RECIPE_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    title: { type: 'string' },
    prep_time_minutes: { type: 'number' },
    servings: { type: 'integer' },
    nutrition: {
      type: 'object',
      additionalProperties: false,
      properties: {
        calories: { type: 'number' },
        protein: { type: 'number' },
        carbs: { type: 'number' },
        fat: { type: 'number' },
      },
      required: ['calories', 'protein', 'carbs', 'fat'],
    },
    ingredients: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          name: { type: 'string' },
          category: { type: 'string', enum: ['MAIN', 'PANTRY'] },
        },
        required: ['name', 'category'],
      },
    },
    steps: { type: 'array', items: { type: 'string' } },
  },
  required: ['title', 'prep_time_minutes', 'servings', 'nutrition', 'ingredients', 'steps'],
}

const isText = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max
const isNumber = (v, max) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max

// Memeriksa bentuk JSON dari AI. Mengembalikan resep yang sudah bersih,
// atau null kalau bentuknya salah.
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

function extractMessageContent(content) {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    return content.map((part) => typeof part === 'string' ? part : part?.text || '').join('')
  }
  return ''
}

export async function generateRecipeWithCloudflare({ ingredients, diet, allergies }) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
  const apiToken = process.env.CLOUDFLARE_API_TOKEN

  if (!accountId || !apiToken) {
    throw aiError(503, 'Layanan AI belum dikonfigurasi di server (CLOUDFLARE_ACCOUNT_ID atau CLOUDFLARE_API_TOKEN kosong). Hubungi admin.')
  }

  const model = process.env.CLOUDFLARE_MODEL || DEFAULT_MODEL
  const baseUrl = process.env.CLOUDFLARE_API_BASE
    || `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1`

  let response
  try {
    response = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiToken}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: 'Kamu adalah asisten koki yang teliti. Buat resep yang aman terhadap alergi dan ikuti instruksi pengguna.',
          },
          { role: 'user', content: buildPrompt({ ingredients, diet, allergies }) },
        ],
        response_format: { type: 'json_schema', json_schema: RECIPE_JSON_SCHEMA },
        temperature: 0.2,
        max_tokens: 1800,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (err) {
    console.error('Gagal memanggil Cloudflare Workers AI:', err.name, err.message)
    throw aiError(502, PESAN_GAGAL_TERHUBUNG)
  }

  if (!response.ok) {
    console.error('Cloudflare Workers AI membalas error HTTP', response.status, (await response.text()).slice(0, 300))
    throw aiError(502, PESAN_GAGAL_TERHUBUNG)
  }

  let text
  try {
    const body = await response.json()
    text = extractMessageContent(body.choices?.[0]?.message?.content)
  } catch {
    throw aiError(502, PESAN_FORMAT_SALAH)
  }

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
