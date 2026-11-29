# Backend Smart Recipe Generator

REST API memakai Node.js + Express 5 + MySQL. Menangani autentikasi (email-password dan Google), RBAC User/Admin,
master bahan, riwayat resep, dan pemanggilan Cloudflare Workers AI.

Panduan lengkap (database, Google Client ID, Cloudflare, daftar endpoint) ada di [README utama](../README.md).

## Menjalankan

```bash
cd backend
npm install
cp .env.example .env     # lalu isi nilainya (Windows: copy .env.example .env)
npm run seed:admin       # membuat akun Admin dari ADMIN_EMAIL / ADMIN_PASSWORD
npm run dev              # http://localhost:5000
```

Isi `.env` yang wajib: koneksi MySQL (`DB_*`), `JWT_SECRET` (minimal 32 karakter), dan untuk fitur AI:

```env
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_API_TOKEN=
CLOUDFLARE_MODEL=@cf/meta/llama-3.3-70b-instruct-fp8-fast
```

`GOOGLE_CLIENT_ID` diisi jika memakai login Google. Jangan memasukkan `.env` atau API token ke Git maupun frontend.

## Script

| Perintah | Fungsi |
|---|---|
| `npm start` | menjalankan backend |
| `npm run dev` | menjalankan backend, restart otomatis saat kode berubah |
| `npm run seed:admin` | membuat akun Admin (satu-satunya cara membuat Admin) |
| `npm test` | menjalankan 46 tes otomatis (butuh database uji, lihat README utama bagian Pengujian) |

Perubahan struktur database ada di folder `database/` (bukan di backend):
`schema.sql` untuk instalasi baru, `migrations/001_sesuaikan_dengan_skpl.sql` untuk upgrade database lama.

## Struktur kode (MVC)

```text
server.js              titik awal: cek JWT_SECRET lalu menjalankan server
src/app.js             menyusun middleware umum, route, dan penanganan error
src/routes/            URL -> controller (+ middleware yang melindunginya)
src/middlewares/       authMiddleware, adminMiddleware, rateLimiter, securityHeaders
src/controllers/       logika: validasi dan keputusan
src/models/            query SQL ke MySQL
src/services/          cloudflareService: prompt, panggil Cloudflare Workers AI, validasi JSON hasil AI
src/utils/validators.js   aturan validasi nama, email, password
src/config/            koneksi database, pilihan diet & alergi
```

## Yang dilindungi di backend

* Password di-hash bcrypt; token JWT hanya berisi `id`, sedangkan role & status akun dibaca dari database di setiap request.
* Route Admin dilindungi `authMiddleware` + `adminMiddleware`; riwayat resep selalu difilter dengan `user_id`.
* Login dibatasi 20 percobaan / 15 menit / IP; generate resep dibatasi 15 kali / 10 menit / pengguna.
* Hasil AI divalidasi bentuk JSON-nya sebelum disimpan; penyimpanan resep memakai transaksi database.
* API token Cloudflare hanya ada di `.env` backend. Kegagalan atau timeout layanan AI dijawab 502 dengan pesan jelas.
