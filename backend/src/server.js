import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { pool } from './config/db.js'
import authRouter from './routes/auth.js'

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET belum diisi. Salin .env.example menjadi .env lalu isi nilainya.')
  process.exit(1)
}

const app = express()
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }))
app.use(express.json({ limit: '10kb' }))

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1')
    res.json({ status: 'ok', database: 'terhubung' })
  } catch {
    res.status(503).json({ status: 'error', database: 'tidak terhubung' })
  }
})

app.use('/api/auth', authRouter)

app.use('/api', (_req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan.' }))

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Data yang dikirim terlalu besar.' })
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Format permintaan tidak valid.' })
  console.error(err)
  res.status(500).json({ message: 'Terjadi kesalahan pada server.' })
})

const PORT = Number(process.env.PORT) || 3001
app.listen(PORT, () => console.log(`Backend berjalan di http://localhost:${PORT}`))
