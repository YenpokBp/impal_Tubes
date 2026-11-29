# Penjelasan Arsitektur dan Alur Kode (untuk presentasi)

## 1. Gambaran besar: Client-Server

```
 Browser (React)  ──HTTP JSON──►  Backend (Express)  ──SQL──►  MySQL
   frontend/                       backend/                      database
                                      │
                                      └──HTTPS JSON──►  Cloudflare Workers AI / Llama (AI)
```

* **Frontend** hanya menampilkan UI dan memanggil API. Ia tidak menyimpan rahasia apa pun.
* **Backend** memegang semua aturan: siapa boleh apa, validasi, API token Cloudflare Workers AI, akses database.
* **Database** menyimpan data permanen.

Kenapa AI dipanggil dari backend? Karena API key tidak boleh sampai ke browser (siapa pun bisa melihatnya lewat
"Inspect"). Itu ketentuan di SKPL bagian Batasan Keamanan.

## 2. MVC di backend

| Bagian | Folder | Tugas | Contoh |
|---|---|---|---|
| **Model** | `models/` | bicara dengan database (query SQL) | `User.findByEmail()` |
| **Controller** | `controllers/` | logika: validasi, keputusan, menyusun jawaban | `AuthController.login()` |
| **Route** | `routes/` | memetakan URL ke controller | `POST /api/auth/login` → `login` |
| **Middleware** | `middlewares/` | "satpam" sebelum controller | cek login, cek Admin |
| **View** | — | digantikan JSON + React (frontend) | |

Aturan sederhana: *route* menentukan URL, *controller* berpikir, *model* bertanya ke database.
Controller tidak menulis SQL; model tidak tahu soal HTTP.

Satu request berjalan seperti ini:

```
request → app.js (cors, baca JSON) → route → middleware (satpam) → controller → model → database
                                                                       └→ jawaban JSON
```

## 3. Alur login email-password

1. Frontend (`LoginPage`) memanggil `api('/auth/login', {email, password})`.
2. `AuthController.login` mencari user lewat `User.findByEmail`.
3. `bcrypt.compare(password, hash)` membandingkan password dengan hash di database.
   (Password asli **tidak pernah disimpan**; hash tidak bisa dikembalikan menjadi password.)
4. Kalau cocok, backend membuat **JWT** berisi `{id: ...}` yang ditandatangani `JWT_SECRET`, dan mengirimnya ke frontend.
5. Frontend menyimpan token (`api.js` → `localStorage`) dan mengirimkannya di header `Authorization: Bearer ...`
   pada setiap permintaan berikutnya.

**JWT** = tiket digital bertanda tangan. Backend bisa memeriksa tiket itu asli atau palsu tanpa menyimpan daftar sesi.

## 4. Alur login Google

1. Pengguna klik tombol Google → Google menampilkan pilih akun.
2. Google memberi **ID Token** ke frontend (bukti bahwa pengguna ini login ke Google).
3. Frontend mengirim token itu ke `POST /api/auth/google`.
4. Backend **memverifikasi sendiri** token itu dengan `google-auth-library`: tanda tangan Google, belum kedaluwarsa,
   dan `aud` = Client ID aplikasi kita. Data dari frontend tidak dipercaya begitu saja.
5. Cari user berdasarkan `google_id` (nilai `sub` dari Google). Belum ada → buat akun baru (role USER). Sudah ada → pakai.
6. Backend mengeluarkan JWT milik aplikasi, sama seperti login biasa.

Kenapa email yang sama tidak otomatis digabung? Kalau ada akun email-password `a@x.com` dan seseorang login Google
dengan `a@x.com`, kita tidak bisa memastikan ia pemilik akun lama. Menggabungkan otomatis bisa jadi celah
pengambilalihan akun, jadi backend menolak dengan pesan yang jelas.

## 5. Middleware = satpam

* `authMiddleware`: baca token → verifikasi → ambil user dari **database** → taruh di `req.user`.
  Tidak ada token / token palsu → 401. Akun NONAKTIF → 403.
* `adminMiddleware`: cek `req.user.role === 'ADMIN'`, kalau bukan → 403.
* `rateLimiter`: menghitung request per pengguna/IP. Kalau melewati batas → 429. Dipakai di login (cegah tebak
  password) dan generate resep (lindungi kuota AI).
* `securityHeaders`: dua header dasar (`nosniff`, `no-store`) di semua jawaban.

Di `adminRoutes.js` satu baris `router.use(authMiddleware, adminMiddleware)` melindungi **semua** route Admin sekaligus.
Karena pengecekan ada di backend, pengguna biasa tetap ditolak walau memanggil API langsung (misalnya lewat Postman).

Role tidak disimpan di dalam token, tetapi dibaca dari database setiap request. Jadi perubahan role/status berlaku langsung.

## 6. Alur Generate Resep (inti aplikasi, UC-06)

1. Pengguna mengetik bahan → frontend memanggil `GET /api/ingredients?q=...` (autocomplete dari tabel `ingredients`).
2. Klik **Generate** → `POST /api/recipes/generate {ingredients, diet, allergies}`.
3. `RecipeController.generateRecipe`:
   * (sebelumnya, route memasang `generateLimiter`: maksimal 15 generate per 10 menit per pengguna);
   * validasi (minimal 1 bahan, maks 20, semua ada di master data, diet/alergi termasuk pilihan yang sah);
   * memanggil `cloudflareService`.
4. `cloudflareService`:
   * menyusun **prompt** (bahan + diet + alergi + bentuk JSON yang diminta);
   * `fetch` ke Cloudflare Workers AI dengan batas waktu 60 detik (kalau gagal → pesan galat jelas, aplikasi tidak crash);
   * `JSON.parse` jawaban lalu `validateRecipe` memeriksa semua field (judul, nutrisi berupa angka, bahan, langkah).
     **Kalau bentuknya salah, resep ditolak dan tidak disimpan** (NFR-05).
5. `Recipe.create` menyimpan ke 4 tabel dalam satu **transaksi** (semua tersimpan atau tidak sama sekali).
6. Backend mengirim resep lengkap + disclaimer; frontend menampilkannya.

## 7. Keamanan dasar yang diterapkan (jika ditanya dosen)

| Ancaman | Penangkal | Di mana |
|---|---|---|
| Password bocor | hash bcrypt | `AuthController.register` |
| SQL Injection | query berparameter (`?`) | semua file `models/` |
| Token dipalsukan | tanda tangan JWT + `JWT_SECRET` | `authMiddleware` |
| User biasa membuka fitur Admin | `adminMiddleware` | `adminRoutes.js` |
| User melihat resep orang lain | semua query riwayat memakai `user_id` | `models/Recipe.js` |
| API key bocor | hanya di `.env` backend | `cloudflareService.js` |
| Prompt injection lewat input bahan | bahan harus ada di master data; diet/alergi dari daftar tetap | `RecipeController` |
| Menebak email yang terdaftar | pesan login salah selalu sama | `AuthController.login` |
| Menebak password berulang-ulang | batas 20 percobaan login / 15 menit / IP | `rateLimiter.js` |
| Kuota AI dihabiskan | batas 15 generate / 10 menit / pengguna | `rateLimiter.js`, `recipeRoutes.js` |

## 8. Pertanyaan yang mungkin muncul

* **Kenapa SKPL menyebut Gemini/OpenAI tapi kode memakai Cloudflare?** Peran Layanan AI Eksternal sama (REST API, JSON
  terstruktur, token hanya di server). Penyedianya diganti karena Cloudflare Workers AI punya paket gratis; logikanya
  terpisah di `cloudflareService.js`, jadi penyedia bisa diganti tanpa menyentuh controller.
* **Kenapa tidak pakai ORM?** Query SQL langsung lebih mudah dipelajari dan dijelaskan; skala proyek kecil.
* **Kenapa `bcryptjs`, bukan `bcrypt`?** Algoritmanya sama; versi JavaScript murni lebih mudah diinstal.
* **Bagaimana kalau Cloudflare Workers AI down?** Backend menangkap error/timeout dan mengirim pesan
  "Gagal terhubung ke Layanan AI. Silakan coba beberapa saat lagi." (graceful degradation, NFR-04).
* **Kenapa resep disimpan di 4 tabel?** Bahan dan langkah adalah daftar (banyak per resep), jadi dipisah (normalisasi).
* **Apa bedanya `schema.sql` dan migration?** `schema.sql` membuat database dari nol; migration mengubah database
  lama tanpa menghapus datanya.
* **Kenapa logout hanya menghapus token di browser?** JWT bersifat stateless; token otomatis kedaluwarsa, dan
  akun bisa dinonaktifkan Admin kapan saja (langsung berlaku karena status dicek ke database).
