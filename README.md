# Smart Recipe Generator

Aplikasi web yang membuat resep dari bahan makanan yang ada di rumah, memakai AI Cloudflare Workers AI (model Llama),
dengan memperhatikan preferensi diet dan alergi pengguna. Dibuat berdasarkan dokumen SKPL Kelompok 1.

## 1. Teknologi

| Bagian | Teknologi |
|---|---|
| Frontend | React 19 + Vite (JavaScript) |
| Backend | Node.js + Express 5, pola MVC sederhana, REST API (JSON) |
| Database | MySQL 8 (library `mysql2`, query SQL biasa berparameter, tanpa ORM) |
| Autentikasi | JWT (`jsonwebtoken`), password di-hash bcrypt (`bcryptjs`), Google Identity Services + `google-auth-library` |
| AI | Cloudflare Workers AI (Llama, dipanggil dari backend dengan `fetch` bawaan Node) |

Catatan: `bcryptjs` adalah bcrypt versi JavaScript murni (algoritma sama, hash sama). Dipilih agar instalasi di Windows
tidak perlu compiler C++.

## 2. Struktur folder

```text
├── frontend/                 React (Vite)
│   ├── .env.example
│   └── src/
│       ├── api.js            satu-satunya tempat memanggil backend (+ simpan token JWT)
│       ├── App.jsx           cek sesi, login/logout
│       ├── data/options.js   pilihan diet & alergi
│       └── pages/            LoginPage, DashboardPage, AdminIngredientsPage, AdminUsersPage
├── backend/
│   ├── server.js             menjalankan server
│   ├── .env.example
│   ├── scripts/seedAdmin.js  membuat akun Admin
│   ├── tests/api.test.js     pengujian otomatis (46 tes)
│   └── src/
│       ├── app.js            menyusun Express + penanganan error
│       ├── config/           database.js, options.js
│       ├── models/           User, Preference, Ingredient, Recipe  (query SQL)
│       ├── controllers/      Auth, User, Ingredient, Recipe, Admin (logika)
│       ├── routes/           daftar endpoint
│       ├── middlewares/      authMiddleware (login), adminMiddleware (role Admin),
│       │                     rateLimiter (batas login & generate), securityHeaders
│       ├── utils/validators.js   aturan validasi nama, email, password
│       └── services/cloudflareService.js   prompt + panggil Llama + validasi JSON
├── database/
│   ├── schema.sql                          struktur lengkap (instalasi BARU)
│   ├── migrations/001_sesuaikan_dengan_skpl.sql   upgrade dari database LAMA
│   ├── seeders/001_ingredients.sql         72 bahan makanan
│   └── smart_recipe_db_original.sql        dump database lama (untuk referensi/uji migration)
├── PENJELASAN_ARSITEKTUR.md  penjelasan alur kode untuk presentasi
└── README.md
```

## 3. Persyaratan

* Node.js 20 atau lebih baru (`node -v`)
* MySQL 8 (boleh lewat XAMPP / Laragon / MySQL Installer)

## 4. Membuat database

Pilih **salah satu**.

**A. Instalasi baru (database masih kosong)**

```bash
mysql -u root -p < database/schema.sql
```

**B. Sudah punya database lama (`smart_recipe_db` dari `database/smart_recipe_db_original.sql`)** — data lama dipertahankan

```bash
mysql -u root -p smart_recipe_db < database/migrations/001_sesuaikan_dengan_skpl.sql
```

> Jalankan migration **satu kali saja**. Menjalankan dua kali akan error karena kolom/tabelnya sudah ada.

Kalau memakai **phpMyAdmin**: buka database `smart_recipe_db` → tab **Import** → pilih file `.sql` yang sesuai.
(Perintah `<` tidak jalan di PowerShell; pakai Command Prompt, Git Bash, atau phpMyAdmin.)

## 5. Mengisi seed data

```bash
mysql -u root -p smart_recipe_db < database/seeders/001_ingredients.sql    # 72 bahan makanan
```

Akun Admin dibuat lewat script (password dibaca dari `.env`, tidak tertulis di kode). Lihat langkah 6 dan 7.

## 6. Environment variable

**Backend**

```bash
cd backend
cp .env.example .env        # Windows: copy .env.example .env
```

Isi `backend/.env`:

| Variabel | Keterangan |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | koneksi MySQL |
| `JWT_SECRET` | teks acak minimal 32 karakter. Buat dengan: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `GOOGLE_CLIENT_ID` | lihat bagian 8 |
| `TRUST_PROXY` | opsional. Isi `1` hanya jika backend ada di belakang reverse proxy (agar batas login/generate membaca IP asli). Kosongkan saat lokal |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_MODEL` | lihat bagian 9 |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | akun Admin awal (hanya dipakai script `seed:admin`) |

**Frontend**

```bash
cd frontend
cp .env.example .env
```

Isi `frontend/.env`: `VITE_API_URL` (default `http://localhost:5000/api`) dan `VITE_GOOGLE_CLIENT_ID`.
File `.env` asli sudah masuk `.gitignore`; jangan di-commit.

## 7. Menjalankan

```bash
# Terminal 1: backend
cd backend
npm install
npm run seed:admin      # membuat akun Admin dari ADMIN_EMAIL / ADMIN_PASSWORD di .env
npm run dev             # http://localhost:5000   (atau: npm start)

# Terminal 2: frontend
cd frontend
npm install
npm run dev             # http://localhost:5173
```

Buka http://localhost:5173. Cek backend hidup: http://localhost:5000/api/health

Server backend menolak berjalan kalau `JWT_SECRET` kosong/pendek (supaya token tidak bisa dipalsukan).

## 8. Mendapatkan Google Client ID

1. Buka https://console.cloud.google.com lalu buat project (atau pilih yang ada).
2. **APIs & Services → OAuth consent screen**: pilih *External*, isi nama aplikasi dan email, simpan.
   Saat masih *Testing*, tambahkan email Google yang akan dipakai uji coba di bagian **Test users**.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**, tipe **Web application**.
4. Di **Authorized JavaScript origins** isi `http://localhost:5173`. (Redirect URI tidak perlu.)
5. Salin **Client ID** ke `GOOGLE_CLIENT_ID` (backend/.env) **dan** `VITE_GOOGLE_CLIENT_ID` (frontend/.env). Nilainya harus sama.
6. Restart backend dan frontend.

Tanpa Client ID, form email-password tetap berfungsi; tombol Google tidak tampil.

## 9. Mengaktifkan Cloudflare Workers AI (Llama)

1. Buat/login ke akun di https://dash.cloudflare.com.
2. Buka bagian **Workers AI** lalu pilih **Use REST API**.
3. Buat **Workers AI API Token**. Jika membuat token sendiri, berikan permission `Workers AI - Read` dan `Workers AI - Edit` sesuai petunjuk Cloudflare.
4. Salin **Account ID** dan API Token ke `backend/.env`:

   ```env
   CLOUDFLARE_ACCOUNT_ID=account_id_kamu
   CLOUDFLARE_API_TOKEN=token_kamu
   CLOUDFLARE_MODEL=@cf/meta/llama-3.3-70b-instruct-fp8-fast
   ```

5. Restart backend. Model default yang digunakan adalah Llama 3.3 70B Instruct Fast. Model ini dipilih karena tercantum sebagai model yang mendukung JSON Mode Workers AI.

Backend memanggil endpoint Chat Completions Cloudflare dan meminta respons JSON Schema agar bentuk resep konsisten. Token hanya disimpan di `.env` backend, jangan pernah memakai prefix `VITE_` atau menaruhnya di frontend.

Jika `CLOUDFLARE_ACCOUNT_ID` atau `CLOUDFLARE_API_TOKEN` belum diisi, endpoint generate mengembalikan HTTP 503 dengan pesan konfigurasi yang jelas. Jika layanan AI gagal atau responsnya tidak valid, backend mengembalikan HTTP 502 dan resep tidak disimpan.

Dokumentasi resmi:
- https://developers.cloudflare.com/workers-ai/get-started/rest-api/
- https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/
- https://developers.cloudflare.com/workers-ai/features/json-mode/

## 10. Daftar endpoint API

Semua diawali `/api`. Kolom "Akses": **Publik** = tanpa login, **Login** = wajib header `Authorization: Bearer <token>`,
**Admin** = login + role ADMIN.

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| GET | `/health` | Publik | cek server hidup |
| POST | `/auth/register` | Publik | registrasi `{nama, email, password}` → `{token, user}` |
| POST | `/auth/login` | Publik | login email-password → `{token, user}` |
| POST | `/auth/google` | Publik | login Google `{credential}` (ID Token) → `{token, user}` |
| GET | `/auth/me` | Login | data pengguna dari token (cek sesi) |
| GET | `/users/me` | Login | profil + preferensi diet & alergi |
| PUT | `/users/me` | Login | ubah `{nama, diet_type, allergies[]}` |
| GET | `/ingredients?q=` | Login | autocomplete bahan (maks 8 hasil) |
| POST | `/recipes/generate` | Login | `{ingredients[], diet?, allergies?}` → generate resep AI, simpan ke riwayat |
| GET | `/recipes` | Login | riwayat resep milik sendiri |
| GET | `/recipes/:id` | Login | detail resep milik sendiri |
| DELETE | `/recipes/:id` | Login | hapus resep milik sendiri |
| GET | `/admin/ingredients?q=` | Admin | daftar master bahan |
| POST | `/admin/ingredients` | Admin | tambah bahan `{nama_bahan, kategori}` |
| PUT | `/admin/ingredients/:id` | Admin | ubah bahan |
| DELETE | `/admin/ingredients/:id` | Admin | hapus bahan |
| GET | `/admin/users` | Admin | daftar pengguna |
| PATCH | `/admin/users/:id/status` | Admin | `{status: "AKTIF" \| "NONAKTIF"}` |

Kode status: 400 input tidak valid · 401 belum login/token salah · 403 bukan Admin atau akun nonaktif ·
404 tidak ditemukan · 409 data kembar (email/bahan) · 413 body terlalu besar · 429 terlalu sering (login / generate) ·
502 Layanan AI gagal/format salah · 503 konfigurasi server belum lengkap.

## 11. Pengujian

Pengujian otomatis ada di `backend/tests/api.test.js` (46 tes, memakai MySQL sungguhan). Tes ini **mengubah isi database**,
jadi pakai database khusus uji:

```bash
mysql -u root -p -e "CREATE DATABASE srg_test CHARACTER SET utf8mb4"
mysql -u root -p srg_test < database/smart_recipe_db_original.sql
sed 's/smart_recipe_db/srg_test/g' database/migrations/001_sesuaikan_dengan_skpl.sql | mysql -u root -p
sed 's/smart_recipe_db/srg_test/g' database/seeders/001_ingredients.sql | mysql -u root -p

cd backend
TEST_DB_NAME=srg_test npm test          # DB_USER / DB_PASSWORD dibaca dari .env
```

(Windows tanpa `sed`: ganti dulu kata `smart_recipe_db` menjadi `srg_test` di salinan file migration & seed, atau
import lewat phpMyAdmin ke database `srg_test`.)

Yang diuji: registrasi, login, Google (kunci tiruan), role & akses Admin, riwayat antar-pengguna, autocomplete,
generate resep (dengan server Cloudflare Workers AI tiruan), validasi JSON AI, CRUD Admin, SQL injection, JWT palsu,
pembatasan jumlah request (login dan generate), body JSON rusak/terlalu besar.
Cloudflare Workers AI dan Google dalam tes ini adalah tiruan lokal, jadi **bukan** pengujian terhadap layanan Cloudflare atau Google yang asli.

## 12. Asumsi yang dipakai

1. Folder frontend dipindah ke `frontend/` mengikuti struktur yang diminta; isi kodenya dipertahankan.
2. Tabel resep memakai struktur lama yang sudah ternormalisasi (`recipes`, `recipe_ingredients`, `recipe_instructions`,
   `recipe_filters`). Hanya ditambah kolom `disclaimer_text`. Nama kolom SKPL → tabel: `nama_masakan` = `recipes.title`,
   `panduan_memasak` = `recipe_instructions`, `estimasi_nutrisi` = `calories/protein/carbs/fat`.
3. Login Google dengan email yang sudah terdaftar sebagai akun email-password **ditolak (409)**, tidak digabung otomatis
   (sesuai ketentuan keamanan). Fitur "tautkan akun" tidak dibuat karena di luar SKPL.
4. Logout bersifat *stateless*: token dihapus di browser (JWT tidak disimpan di server). Token otomatis kedaluwarsa
   sesuai `JWT_EXPIRES_IN` (default 1 hari). Role dan status akun dibaca ulang dari database di setiap request,
   jadi akun yang dinonaktifkan Admin langsung ditolak walau tokennya belum kedaluwarsa.
5. Admin hanya bisa dibuat lewat `npm run seed:admin`. Registrasi lewat web selalu menghasilkan role USER.
6. Diet & alergi saat generate diambil dari form (yang terisi otomatis dari profil, sesuai UI awal). Kalau tidak dikirim,
   backend memakai preferensi dari profil di database.
7. Setiap bahan yang dikirim ke generate harus ada di master data (ini juga mencegah teks sembarangan masuk ke prompt AI).
8. Alergi disimpan sebagai teks dipisah koma di kolom `allergies`.
9. Filter "batas waktu memasak" (ada di Laporan Konstruksi, tidak ada di SKPL) tidak dibuat.
10. Token JWT disimpan di `localStorage` (paling sederhana). Untuk produksi sebenarnya lebih aman memakai cookie HttpOnly.
11. Pembatasan request (`middlewares/rateLimiter.js`): login maksimal 20 percobaan per 15 menit per IP, generate resep
    maksimal 15 kali per 10 menit per pengguna (melindungi kuota Cloudflare Workers AI). Hitungan disimpan di memori
    server, cukup untuk satu server. HTTPS diatur saat deployment, bukan di kode.
12. SKPL menyebut layanan AI "Google Gemini API / OpenAI API". Implementasi memakai **Cloudflare Workers AI (Llama)** sebagai
    Layanan AI Eksternal. Perannya sama (REST API, keluaran JSON terstruktur, API token hanya di server), hanya penyedianya
    berbeda. Kode Gemini lama sudah dihapus.
13. Untuk produksi, jangan memakai user `root` MySQL. Buat user khusus aplikasi dengan hak `SELECT, INSERT, UPDATE, DELETE`
    pada database `smart_recipe_db`.
