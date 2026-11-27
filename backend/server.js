// server.js: titik awal. Menjalankan: npm start (atau npm run dev)
import 'dotenv/config'
import app from './src/app.js'

// Tanpa JWT_SECRET yang kuat, token bisa dipalsukan. Jadi server menolak berjalan.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET belum diatur atau kurang dari 32 karakter. Lihat backend/.env.example.')
  process.exit(1)
}

const port = process.env.PORT || 5000
app.listen(port, () => console.log(`Backend berjalan di http://localhost:${port}`))
