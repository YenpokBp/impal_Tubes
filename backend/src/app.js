// app.js: menyusun aplikasi Express (middleware umum, route, penanganan error).
// File ini TIDAK menjalankan server; itu tugas server.js.
import express from 'express'
import cors from 'cors'
import authRoutes from './routes/authRoutes.js'
import userRoutes from './routes/userRoutes.js'
import ingredientRoutes from './routes/ingredientRoutes.js'
import recipeRoutes from './routes/recipeRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import securityHeaders from './middlewares/securityHeaders.js'

const app = express()

app.disable('x-powered-by') // jangan beritahu penyerang bahwa ini Express

// Jika backend ada di belakang proxy (Nginx, Render, dst), isi TRUST_PROXY=1 di .env
// supaya batas login/generate membaca IP pengguna yang asli, bukan IP proxy.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY))

app.use(securityHeaders)

// CORS: hanya frontend kita yang boleh memanggil API ini dari browser
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }))
app.use(express.json({ limit: '20kb' })) // membaca body JSON ke req.body

// Di Express 5, req.body = undefined kalau permintaan tidak membawa JSON.
// Dibuat objek kosong supaya controller tidak error saat membaca req.body.xxx.
app.use((req, res, next) => {
  req.body ??= {}
  next()
})

app.get('/api/health', (req, res) => res.json({ status: 'ok' }))

app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/ingredients', ingredientRoutes)
app.use('/api/recipes', recipeRoutes)
app.use('/api/admin', adminRoutes)

// Route yang tidak dikenal
app.use((req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan.' }))

// Penanganan error terpusat (4 parameter = error handler).
// Error yang kita lempar sendiri membawa err.status (mis. 502 dari AI);
// error tak terduga (bug, database mati) dijawab 500 tanpa membocorkan detailnya.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Format JSON tidak valid.' })
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Data yang dikirim terlalu besar.' })
  }
  if (err.status) {
    return res.status(err.status).json({ message: err.message })
  }
  // Cetak stack saja (bukan seluruh objek error): objek error mysql2 memuat query SQL beserta nilainya.
  console.error(err.stack || err)
  res.status(500).json({ message: 'Terjadi kesalahan pada server.' })
})

export default app
