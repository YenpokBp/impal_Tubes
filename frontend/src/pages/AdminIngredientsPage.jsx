// Halaman Admin: kelola master data bahan (lihat, cari, tambah, ubah, hapus).
// Semua data datang dari /api/admin/ingredients. Backend menolak non-Admin (403).
import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { api } from '../api.js'

export default function AdminIngredientsPage() {
  const [items, setItems] = useState([])
  const [keyword, setKeyword] = useState('')
  const [reload, setReload] = useState(0) // dinaikkan untuk memuat ulang daftar
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const [newNama, setNewNama] = useState('')
  const [newKategori, setNewKategori] = useState('')

  const [editId, setEditId] = useState(null)
  const [editNama, setEditNama] = useState('')
  const [editKategori, setEditKategori] = useState('')
  const [confirmId, setConfirmId] = useState(null)

  // Muat daftar bahan (dengan jeda 250 ms saat mengetik di kolom cari)
  useEffect(() => {
    let batal = false
    const timer = setTimeout(async () => {
      try {
        const data = await api(`/admin/ingredients?q=${encodeURIComponent(keyword.trim())}`)
        if (!batal) setItems(data.ingredients)
      } catch (err) {
        if (!batal) setError(err.message)
      }
    }, 250)
    return () => { batal = true; clearTimeout(timer) }
  }, [keyword, reload])

  // Menjalankan sebuah aksi, lalu menampilkan pesan sukses / error dan memuat ulang daftar
  async function run(action, successMessage) {
    setError(''); setInfo('')
    try {
      await action()
      setInfo(successMessage)
      setReload((n) => n + 1)
      return true
    } catch (err) {
      setError(err.message)
      return false
    }
  }

  async function handleAdd(e) {
    e.preventDefault()
    const ok = await run(
      () => api('/admin/ingredients', { method: 'POST', body: { nama_bahan: newNama, kategori: newKategori || 'Lainnya' } }),
      'Bahan ditambahkan.',
    )
    if (ok) { setNewNama(''); setNewKategori('') }
  }

  function startEdit(item) {
    setEditId(item.ingredient_id); setEditNama(item.nama_bahan); setEditKategori(item.kategori)
    setConfirmId(null)
  }

  async function saveEdit() {
    const ok = await run(
      () => api(`/admin/ingredients/${editId}`, { method: 'PUT', body: { nama_bahan: editNama, kategori: editKategori } }),
      'Bahan diperbarui.',
    )
    if (ok) setEditId(null)
  }

  async function handleDelete(id) {
    await run(() => api(`/admin/ingredients/${id}`, { method: 'DELETE' }), 'Bahan dihapus.')
    setConfirmId(null)
  }

  return (
    <>
      <header className="page-head">
        <h1>Kelola master bahan</h1>
        <p className="muted">Daftar ini menjadi sumber saran autocomplete saat pengguna memasukkan bahan.</p>
      </header>

      {error && <div className="panel status error" role="alert"><Icon name="alert" size={18} /> {error}</div>}
      {info && <p className="ok" role="status">{info}</p>}

      <section className="panel">
        <h2>Tambah bahan</h2>
        <form className="inline-form" onSubmit={handleAdd}>
          <div>
            <label htmlFor="new-nama" className="label">Nama bahan</label>
            <input id="new-nama" className="field-input" value={newNama} maxLength={100}
              onChange={(e) => setNewNama(e.target.value)} placeholder="Contoh: Daging Ayam" />
          </div>
          <div>
            <label htmlFor="new-kategori" className="label">Kategori</label>
            <input id="new-kategori" className="field-input" value={newKategori} maxLength={50}
              onChange={(e) => setNewKategori(e.target.value)} placeholder="Contoh: Protein" />
          </div>
          <button type="submit" className="btn" disabled={newNama.trim().length < 2}>Tambah</button>
        </form>
      </section>

      <section className="panel">
        <h2>Daftar bahan ({items.length})</h2>
        <div>
          <label htmlFor="cari-bahan" className="label">Cari bahan</label>
          <input id="cari-bahan" className="field-input" value={keyword} onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ketik nama bahan" />
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Nama bahan</th><th>Kategori</th><th className="col-actions">Aksi</th></tr>
            </thead>
            <tbody>
              {items.length === 0 && (
                <tr><td colSpan="3" className="muted">Tidak ada bahan yang cocok.</td></tr>
              )}
              {items.map((item) => (
                <tr key={item.ingredient_id}>
                  {editId === item.ingredient_id ? (
                    <>
                      <td><input className="field-input" aria-label="Nama bahan" value={editNama} maxLength={100}
                        onChange={(e) => setEditNama(e.target.value)} /></td>
                      <td><input className="field-input" aria-label="Kategori" value={editKategori} maxLength={50}
                        onChange={(e) => setEditKategori(e.target.value)} /></td>
                      <td className="col-actions">
                        <button type="button" className="link" onClick={saveEdit}>Simpan</button>{' '}
                        <button type="button" className="link" onClick={() => setEditId(null)}>Batal</button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td>{item.nama_bahan}</td>
                      <td>{item.kategori}</td>
                      <td className="col-actions">
                        {confirmId === item.ingredient_id ? (
                          <>
                            <button type="button" className="link danger" onClick={() => handleDelete(item.ingredient_id)}>Hapus</button>{' '}
                            <button type="button" className="link" onClick={() => setConfirmId(null)}>Batal</button>
                          </>
                        ) : (
                          <>
                            <button type="button" className="link" onClick={() => startEdit(item)}>Ubah</button>{' '}
                            <button type="button" className="link danger" onClick={() => setConfirmId(item.ingredient_id)}>Hapus</button>
                          </>
                        )}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
