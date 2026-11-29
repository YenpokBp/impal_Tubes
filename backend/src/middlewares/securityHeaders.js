// securityHeaders: dua header keamanan dasar untuk semua jawaban API.
export default function securityHeaders(req, res, next) {
  res.set('X-Content-Type-Options', 'nosniff') // browser tidak boleh menebak tipe isi sendiri
  res.set('Cache-Control', 'no-store')         // data pribadi (profil, riwayat) jangan disimpan cache
  next()
}
