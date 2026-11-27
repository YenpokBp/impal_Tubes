// app.js: menyusun aplikasi Express (middleware umum, route, penanganan error).
// File ini TIDAK menjalankan server; itu tugas server.js.
import express from 'express'
import cors from 'cors'
import authRoutes from './routes/authRoutes.js'
import userRoutes from './routes/userRoutes.js'
import ingredientRoutes from './routes/ingredientRoutes.js'
import recipeRoutes from './routes/recipeRoutes.js'
import adminRoutes from './routes/adminRoutes.js'

const app = express()

// CORS: hanya frontend kita yang boleh memanggil API ini dari browser
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }))
app.use(express.json({ limit: '100kb' })) // membaca body JSON ke req.body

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
  if (err.status) {
    return res.status(err.status).json({ message: err.message })
  }
  console.error(err)
  res.status(500).json({ message: 'Terjadi kesalahan pada server.' })
})

export default app
