// adminMiddleware: "Apakah pengguna ini ADMIN?"
// Harus dipasang SETELAH authMiddleware (karena memakai req.user).
// Role diambil dari database, jadi pengguna biasa tidak bisa memalsukannya.
export default function adminMiddleware(req, res, next) {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Akses ditolak. Halaman ini hanya untuk Admin.' })
  }
  next()
}
