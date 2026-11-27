# Backend Smart Recipe Generator

Express + MySQL untuk autentikasi, pengelolaan resep, bahan makanan, dan integrasi Cloudflare Workers AI.

## Menjalankan

1. Pastikan MySQL aktif dan database `smart_recipe_db` sudah dibuat sesuai panduan database di README utama.
2. Dari folder `backend/`, jalankan:
   ```bash
   npm install
   ```
3. Salin `.env.example` menjadi `.env`, lalu isi konfigurasi database, `JWT_SECRET`, Google OAuth (jika memakai Google Login), serta Cloudflare Workers AI:
   ```env
   CLOUDFLARE_ACCOUNT_ID=
   CLOUDFLARE_API_TOKEN=
   CLOUDFLARE_MODEL=@cf/meta/llama-3.3-70b-instruct-fp8-fast
   ```
4. Jalankan backend:
   ```bash
   npm run dev
   ```

Jangan memasukkan `.env` atau API Token ke Git maupun frontend.

## Script yang tersedia

- `npm start`: menjalankan backend.
- `npm run dev`: menjalankan backend dalam mode watch.
- `npm run seed:admin`: membuat akun admin sesuai konfigurasi yang didukung script.
- `npm test`: menjalankan pengujian backend.

Untuk penyesuaian database lama, gunakan migration utama:
`database/migrations/001_sesuaikan_dengan_skpl.sql`.

## Endpoint utama

| Method | Path |
|---|---|
| POST | `/api/auth/register` |
| POST | `/api/auth/login` |
| POST | `/api/auth/google` |
| GET | `/api/auth/me` |
| GET | `/api/health` |
