// Halaman Admin: daftar akun pengguna + aktifkan / nonaktifkan akun.
import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { api } from '../api.js'

// Teks cara login berdasarkan kolom yang terisi di database
function loginMethod(u) {
  if (u.punya_password && u.punya_google) return 'Email dan Google'
  return u.punya_google ? 'Google' : 'Email'
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [reload, setReload] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/admin/users')
      .then((data) => setUsers(data.users))
      .catch((err) => setError(err.message))
  }, [reload])

  async function toggleStatus(u) {
    setError('')
    const statusBaru = u.status === 'AKTIF' ? 'NONAKTIF' : 'AKTIF'
    try {
      await api(`/admin/users/${u.user_id}/status`, { method: 'PATCH', body: { status: statusBaru } })
      setReload((n) => n + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <>
      <header className="page-head">
        <h1>Kelola akun pengguna</h1>
        <p className="muted">Akun yang dinonaktifkan tidak dapat login dan sesinya langsung berhenti.</p>
      </header>

      {error && <div className="panel status error" role="alert"><Icon name="alert" size={18} /> {error}</div>}

      <section className="panel">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Nama</th><th>Email</th><th>Peran</th><th>Login</th><th>Status</th><th className="col-actions">Aksi</th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.user_id}>
                  <td>{u.nama}</td>
                  <td>{u.email}</td>
                  <td>{u.role === 'ADMIN' ? 'Admin' : 'Pengguna'}</td>
                  <td>{loginMethod(u)}</td>
                  <td>
                    <span className={`badge ${u.status === 'AKTIF' ? 'ok' : 'off'}`}>
                      {u.status === 'AKTIF' ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="col-actions">
                    <button type="button" className={`link ${u.status === 'AKTIF' ? 'danger' : ''}`}
                      onClick={() => toggleStatus(u)}>
                      {u.status === 'AKTIF' ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
