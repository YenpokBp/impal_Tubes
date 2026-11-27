# Backend Smart Recipe Generator

Express + MySQL untuk registrasi dan login (bcrypt + JWT).

## Menjalankan

1. Pastikan MySQL aktif (XAMPP) dan `smart_recipe_db` sudah diimpor
   (`src/config/smart_recipe_db.sql` lewat phpMyAdmin).
2. Di folder `backend/`:
   ```
   npm install
   copy .env.example .env      (Mac/Linux: cp .env.example .env)
   ```
   Lalu isi `JWT_SECRET` di `.env` dengan string acak.
3. Migrasi dan isi password akun lama (cukup sekali):
   ```
   npm run migrate
   npm run seed
   ```
   `migrate` menambah kolom `password_hash` dan membuat `google_id` boleh NULL.
   `seed` mengisi password awal `Resep12345` untuk 5 akun lama (ibad@example.com, dst.).
4. Jalankan backend: `npm start` (port 3001). Cek: http://localhost:3001/api/health
5. Di terminal lain, folder utama: `npm run dev` (frontend, port 5173; `/api` diteruskan ke backend).

## Endpoint

| Method | Path | Body | Respons |
|---|---|---|---|
| POST | /api/auth/register | nama, email, password | 201 token + user; 400 validasi; 409 email sudah terdaftar |
| POST | /api/auth/login | email, password | 200 token + user; 400 validasi; 401 email atau password salah |
| GET | /api/health | - | status koneksi database |

## Aturan validasi server

| Field | Aturan |
|---|---|
| Email | wajib; format valid (tanpa titik berurutan, domain ber-TLD); maks 255 karakter; bagian sebelum @ maks 64; huruf besar/kecil dianggap sama |
| Nama (daftar) | wajib; 2-100 karakter setelah trim; hanya huruf, spasi, titik, apostrof, tanda hubung |
| Password (daftar) | 8-72 karakter; wajib ada huruf dan angka |
| Password (login) | wajib; maks 128 karakter |
| Body JSON | maks 10 KB (413); JSON rusak (400) |

Akun lama (user_id 1-5) tidak punya password sampai `npm run seed` dijalankan.
Role ADMIN untuk email berawalan `admin` hanyalah demo mengikuti frontend (tidak ada kolom role).
