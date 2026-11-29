# Ringkasan Keamanan: Smart Recipe Generator

Versi sederhana yang mudah dijelaskan. Semua poin di bawah sudah diuji otomatis (`npm test`, 46 tes).

## Yang sudah diterapkan

| Aspek | Penerapan | Lokasi |
|---|---|---|
| Password | hash bcrypt, tidak pernah dikirim ke klien; maksimal 72 byte (batas bcrypt) | `AuthController`, `utils/validators.js` |
| Autentikasi | JWT (HS256) berisi `id` saja; `JWT_SECRET` wajib >= 32 karakter | `AuthController`, `authMiddleware`, `server.js` |
| Otorisasi | role & status dibaca dari database tiap request; RBAC Admin di level router | `authMiddleware`, `adminMiddleware`, `adminRoutes` |
| Akses data | semua query riwayat resep memakai `user_id` (resep orang lain dijawab 404) | `models/Recipe.js` |
| Google Login | ID Token diverifikasi di backend (tanda tangan, audience, email terverifikasi); tidak digabung otomatis dengan akun email-password | `AuthController.loginWithGoogle` |
| SQL Injection | query berparameter (`?`) | semua `models/` |
| Input | validasi tipe & panjang di backend; body JSON maks 20 kb; bahan harus ada di master data; diet/alergi dari daftar tetap (cegah prompt injection) | controller, `validators.js` |
| API key | token Cloudflare hanya di `.env` backend, tidak pernah ke frontend | `cloudflareService.js` |
| Hasil AI | JSON divalidasi sebelum disimpan; timeout 60 detik; gagal -> 502 tanpa crash | `cloudflareService.js` |
| Batas request | login 20 percobaan / 15 menit / IP; generate resep 15 kali / 10 menit / pengguna (429) | `middlewares/rateLimiter.js` |
| Header | `X-Content-Type-Options`, `Cache-Control: no-store`, `X-Powered-By` dimatikan | `securityHeaders.js`, `app.js` |
| Error | error tak terduga dijawab 500 generik; log hanya stack (tanpa query SQL) | `app.js` |
| Transaksi | penyimpanan resep (4 tabel) dalam satu transaksi | `models/Recipe.js` |

## Yang perlu dilakukan saat deploy (di luar kode)

1. Jangan pakai `root` MySQL. Buat user khusus:
   ```sql
   CREATE USER 'srg_app'@'localhost' IDENTIFIED BY '<password-kuat>';
   GRANT SELECT, INSERT, UPDATE, DELETE ON smart_recipe_db.* TO 'srg_app'@'localhost';
   ```
   (`seed:admin` dan migration dijalankan sekali dengan user admin database.)
2. Pakai HTTPS, dan set `FRONTEND_URL` persis sama dengan alamat frontend.
3. Jika ada reverse proxy, isi `TRUST_PROXY=1` agar batas per-IP membaca IP pengguna asli.
4. Token Cloudflare dengan izin Workers AI saja; `JWT_SECRET` acak panjang; password Admin kuat.

## Keterbatasan yang diketahui (sengaja dibiarkan agar kode tetap sederhana)

* Token JWT disimpan di `localStorage` (rentan jika ada XSS). Risiko rendah karena React meng-escape output dan tidak ada
  `dangerouslySetInnerHTML`. Alternatif lebih aman: cookie HttpOnly (perlu mengubah alur login).
* Logout hanya menghapus token di browser; token kedaluwarsa sendiri (default 1 hari) dan akun nonaktif langsung ditolak.
* Batas request disimpan di memori satu server. Untuk banyak server, pindahkan ke Redis.
* Waktu respons login berbeda sedikit antara email terdaftar dan tidak (bcrypt hanya jalan jika email ada). Dimitigasi
  oleh batas 20 percobaan/15 menit dan pesan error yang sama.
* Registrasi memberi pesan "email sudah terdaftar" (perlu untuk kemudahan pengguna).
