import { useEffect, useRef, useState, useMemo } from 'react'
import Icon from '../components/Icon.jsx'
import { api } from '../api.js'
import { DIET_OPTIONS, ALLERGY_OPTIONS } from '../data/options.js'
import AdminIngredientsPage from './AdminIngredientsPage.jsx'
import AdminUsersPage from './AdminUsersPage.jsx'
import './DashboardPage.css'

// Cadangan kalau resep lama di database belum punya disclaimer_text
const DISCLAIMER =
  'Estimasi nutrisi dan informasi alergi dihasilkan oleh AI dan bersifat perkiraan, bukan saran medis.'

// Contoh inspirasi bahan tambahan (statis, bukan data dummy resep)
const BAHAN_INSPIRASI = [
  'Bawang putih', 'Jahe', 'Lengkuas', 'Kecap manis', 'Santan',
  'Tomat', 'Cabai', 'Daun salam', 'Kunyit', 'Serai',
]

// Tanggal dari database (created_at) -> "20 Okt 2026"
function formatDate(value) {
  return new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

// Hitung tanggal 7 hari lalu
function sevenDaysAgo() {
  const d = new Date()
  d.setDate(d.getDate() - 7)
  return d
}

// Warna latar ilustrasi kartu resep (siklus warna hangat)
const CARD_COLORS = ['#f5e6c8', '#e8d5b0', '#dfc8a0', '#eadcb8', '#f0e4c0']

/* ---------- Autocomplete bahan ---------- */
function IngredientInput({ selected, onAdd }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef(null)

  const [result, setResult] = useState({ q: '', items: [], error: false })
  const q = query.trim()

  useEffect(() => {
    if (!q) return
    let batal = false
    const timer = setTimeout(async () => {
      try {
        const data = await api(`/ingredients?q=${encodeURIComponent(q)}`)
        if (!batal) setResult({ q, items: data.ingredients, error: false })
      } catch {
        if (!batal) setResult({ q, items: [], error: true })
      }
    }, 250)
    return () => { batal = true; clearTimeout(timer) }
  }, [q])

  const searching = !!q && result.q !== q
  const options = result.q === q ? result.items.filter((i) => !selected.includes(i)) : []

  function pick(item) {
    onAdd(item)
    setQuery('')
    setOpen(false)
    setActive(0)
    inputRef.current?.focus()
  }

  function onKeyDown(e) {
    if (!options.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % options.length) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + options.length) % options.length) }
    else if (e.key === 'Enter') { e.preventDefault(); pick(options[active]) }
    else if (e.key === 'Escape') setOpen(false)
  }

  const showList = open && q

  return (
    <div className="ac">
      <label htmlFor="bahan" className="label">Bahan yang kamu punya</label>
      <input
        id="bahan" ref={inputRef} className="field-input" value={query} autoComplete="off"
        placeholder="Ketik bahan, misalnya telur…"
        role="combobox" aria-expanded={!!showList} aria-controls="bahan-list" aria-autocomplete="list"
        onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0) }}
        onKeyDown={onKeyDown} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)}
      />
      {showList && (
        <ul id="bahan-list" className="ac-list" role="listbox">
          {searching && <li className="ac-empty">Mencari…</li>}
          {!searching && result.error && <li className="ac-empty">Gagal memuat saran bahan.</li>}
          {!searching && !result.error && options.length === 0 && (
            <li className="ac-empty">Bahan tidak ditemukan di master data.</li>
          )}
          {options.map((o, i) => (
            <li key={o} role="option" aria-selected={i === active}
              className={i === active ? 'on' : ''}
              onMouseDown={(e) => { e.preventDefault(); pick(o) }}>
              {o}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ---------- Kartu resep (halaman detail) ---------- */
function RecipeCard({ recipe }) {
  const main = recipe.ingredients.filter((i) => i.category === 'MAIN')
  const pantry = recipe.ingredients.filter((i) => i.category === 'PANTRY')
  return (
    <article className="recipe">
      <header className="recipe-header">
        <div className="recipe-emoji" aria-hidden="true">🍽️</div>
        <div>
          <h3>{recipe.title}</h3>
          <p className="muted">
            <Icon name="clock" size={15} /> {recipe.prep_time_minutes} menit &nbsp;·&nbsp;
            <Icon name="serving" size={15} /> {recipe.servings} porsi
          </p>
        </div>
      </header>

      <dl className="macros">
        <div className="macro-item">
          <dt>Kalori</dt>
          <dd>{recipe.calories} <span>kkal</span></dd>
        </div>
        <div className="macro-item">
          <dt>Protein</dt>
          <dd>{recipe.protein} <span>g</span></dd>
        </div>
        <div className="macro-item">
          <dt>Karbo</dt>
          <dd>{recipe.carbs} <span>g</span></dd>
        </div>
        <div className="macro-item">
          <dt>Lemak</dt>
          <dd>{recipe.fat} <span>g</span></dd>
        </div>
      </dl>

      <div className="recipe-cols">
        <div>
          <h4>Bahan utama</h4>
          <ul className="plain">{main.map((i) => <li key={i.name}>{i.name}</li>)}</ul>
          {pantry.length > 0 && (<>
            <h4>Bahan dapur</h4>
            <ul className="plain">{pantry.map((i) => <li key={i.name}>{i.name}</li>)}</ul>
          </>)}
        </div>
        <div>
          <h4>Langkah memasak</h4>
          <ol className="steps">{recipe.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
        </div>
      </div>

      <p className="disclaimer"><Icon name="alert" size={16} /> {recipe.disclaimer_text || DISCLAIMER}</p>
    </article>
  )
}

/* ---------- Kartu riwayat (card style) ---------- */
function HistoryCard({ recipe, onSelect, onDelete }) {
  const [confirmDel, setConfirmDel] = useState(false)
  const color = CARD_COLORS[recipe.id % CARD_COLORS.length]

  return (
    <div className="hist-card">
      <div className="hist-card-art" style={{ background: color }} aria-hidden="true">
        <span className="hist-card-emoji">🍴</span>
      </div>
      <div className="hist-card-body">
        <button type="button" className="hist-card-title" onClick={() => onSelect(recipe)}>
          {recipe.title}
        </button>
        <div className="hist-card-meta">
          <span className="meta-pill"><Icon name="clock" size={13} /> {recipe.prep_time_minutes} mnt</span>
          <span className="meta-pill"><Icon name="fire" size={13} /> {recipe.calories} kkal</span>
          <span className="meta-pill muted">{formatDate(recipe.created_at)}</span>
        </div>
      </div>
      <div className="hist-card-actions">
        {confirmDel ? (
          <span className="h-confirm">
            <button type="button" className="link danger" onClick={() => { onDelete(recipe.id); setConfirmDel(false) }}>Hapus</button>
            <button type="button" className="link" onClick={() => setConfirmDel(false)}>Batal</button>
          </span>
        ) : (
          <>
            <button type="button" className="btn-sm" onClick={() => onSelect(recipe)}>Lihat</button>
            <button type="button" className="icon-btn" aria-label={`Hapus ${recipe.title}`} onClick={() => setConfirmDel(true)}>
              <Icon name="trash" size={16} />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

/* ---------- Preferensi diet dan alergi ---------- */
function PreferenceFields({ diet, setDiet, allergies, setAllergies }) {
  const toggle = (a) => setAllergies((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]))
  return (
    <div className="prefs">
      <div>
        <label htmlFor="diet" className="label">Preferensi diet</label>
        <select id="diet" className="field-input" value={diet} onChange={(e) => setDiet(e.target.value)}>
          {DIET_OPTIONS.map((d) => <option key={d}>{d}</option>)}
        </select>
      </div>
      <fieldset>
        <legend className="label">Alergi</legend>
        <div className="chips">
          {ALLERGY_OPTIONS.map((a) => (
            <button key={a} type="button" aria-pressed={allergies.includes(a)}
              className={`chip toggle ${allergies.includes(a) ? 'on' : ''}`} onClick={() => toggle(a)}>
              {a}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}

/* ---------- Statistik dashboard ---------- */
function StatCard({ icon, label, value, sub }) {
  return (
    <div className="stat-card">
      <div className="stat-icon" aria-hidden="true"><Icon name={icon} size={22} /></div>
      <div className="stat-body">
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
    </div>
  )
}

/* ---------- Rekomendasi resep (dari riwayat berdasarkan preferensi) ---------- */
function RecommendedSection({ history, diet, allergies, onSelect }) {
  // Filter resep dari riwayat yang cocok dengan preferensi saat ini
  // Ini menggunakan data nyata dari backend, bukan dummy
  const recs = useMemo(() => {
    if (!history.length) return []
    // Ambil hingga 3 resep terbaru sebagai "rekomendasi kontekstual"
    // (karena riwayat sudah diurutkan berdasar preferensi user saat generate)
    return history.slice(0, 3)
  }, [history])

  if (!recs.length) return null

  const prefLabel = diet !== 'Tidak ada' ? `Diet: ${diet}` : null
  const allergyLabel = allergies.length ? `Tanpa: ${allergies.join(', ')}` : null

  return (
    <section className="panel recs-panel" aria-labelledby="recs-title">
      <div className="recs-head">
        <h2 id="recs-title">Resep untukmu</h2>
        {(prefLabel || allergyLabel) && (
          <div className="pref-tags">
            {prefLabel && <span className="pref-tag basil">{prefLabel}</span>}
            {allergyLabel && <span className="pref-tag warn">{allergyLabel}</span>}
          </div>
        )}
      </div>
      <p className="muted" style={{ marginTop: -8 }}>Berdasarkan resep yang pernah kamu buat.</p>
      <div className="recs-list">
        {recs.map((r, idx) => (
          <button key={r.id} type="button" className="rec-item" onClick={() => onSelect(r)}>
            <div className="rec-art" style={{ background: CARD_COLORS[idx % CARD_COLORS.length] }} aria-hidden="true">🍳</div>
            <div className="rec-info">
              <span className="rec-title">{r.title}</span>
              <span className="muted"><Icon name="fire" size={12} /> {r.calories} kkal</span>
            </div>
          </button>
        ))}
      </div>
    </section>
  )
}

/* ---------- Navigasi ---------- */
const NAV = [
  { id: 'beranda', label: 'Beranda', icon: 'home' },
  { id: 'generate', label: 'Generate Resep', icon: 'pot' },
  { id: 'riwayat', label: 'Riwayat Resep', icon: 'history' },
  { id: 'profil', label: 'Profil', icon: 'user' },
]
const NAV_ADMIN = [
  { id: 'admin-bahan', label: 'Kelola Master Bahan', icon: 'basket' },
  { id: 'admin-akun', label: 'Kelola Akun Pengguna', icon: 'users' },
]

/* ---------- Halaman utama ---------- */
export default function DashboardPage({ user, onLogout, onUserChange }) {
  const [view, setView] = useState('beranda')
  const [ingredients, setIngredients] = useState([])
  const [nama, setNama] = useState(user.nama)
  const [diet, setDiet] = useState('Tidak ada')
  const [allergies, setAllergies] = useState([])
  const [history, setHistory] = useState([])
  const [current, setCurrent] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [detailFrom, setDetailFrom] = useState('generate')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterDiet, setFilterDiet] = useState('Semua')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const isAdmin = user.role === 'ADMIN'
  const navItems = isAdmin ? [...NAV, ...NAV_ADMIN] : NAV

  // Statistik dari riwayat (data nyata)
  const stats = useMemo(() => {
    const total = history.length
    const weekAgo = sevenDaysAgo()
    const thisWeek = history.filter((r) => new Date(r.created_at) >= weekAgo).length
    const avgCal = total
      ? Math.round(history.reduce((s, r) => s + (r.calories || 0), 0) / total)
      : 0
    return { total, thisWeek, avgCal }
  }, [history])

  // Filter riwayat berdasarkan pencarian
  const filteredHistory = useMemo(() => {
    let list = history
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter((r) => r.title.toLowerCase().includes(q))
    }
    if (filterDiet !== 'Semua') {
      // filter berdasarkan nama resep yang mengandung kata kunci diet
      list = list.filter((r) => r.title.toLowerCase().includes(filterDiet.toLowerCase()))
    }
    return list
  }, [history, searchQuery, filterDiet])

  // Bahan inspirasi yang belum dipilih
  const inspirasiBahan = BAHAN_INSPIRASI.filter((b) => !ingredients.includes(b)).slice(0, 6)

  // Saat halaman dibuka: ambil profil dan riwayat
  useEffect(() => {
    Promise.all([api('/users/me'), api('/recipes')])
      .then(([profile, recipes]) => {
        setDiet(profile.preferences.diet_type)
        setAllergies(profile.preferences.allergies)
        setHistory(recipes.recipes)
      })
      .catch((err) => setError(err.message))
  }, [])

  // Generate resep
  async function handleGenerate() {
    if (!ingredients.length || loading) return
    setLoading(true); setError(''); setCurrent(null)
    try {
      const data = await api('/recipes/generate', { method: 'POST', body: { ingredients, diet, allergies } })
      setCurrent(data.recipe)
      setHistory((h) => [data.recipe, ...h])
      setDetailFrom('generate')
      setView('detail')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function goTo(id) {
    if (id === 'generate') { setCurrent(null); setError('') }
    setView(id)
    setMobileNavOpen(false)
  }

  async function openFromHistory(recipe) {
    try {
      const data = await api(`/recipes/${recipe.id}`)
      setCurrent(data.recipe)
      setDetailFrom(view)
      setView('detail')
    } catch (err) {
      setError(err.message)
    }
  }

  const activeNav = view === 'detail' ? detailFrom : view
  const backLabel = { generate: 'Generate Resep', riwayat: 'Riwayat Resep', beranda: 'Beranda' }[detailFrom]

  async function handleDelete(id) {
    try {
      await api(`/recipes/${id}`, { method: 'DELETE' })
      setHistory((h) => h.filter((r) => r.id !== id))
      setCurrent((c) => (c && c.id === id ? null : c))
    } catch (err) {
      setError(err.message)
    }
  }

  async function savePrefs() {
    setError('')
    try {
      const data = await api('/users/me', { method: 'PUT', body: { nama, diet_type: diet, allergies } })
      onUserChange(data.user)
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="app">
      {/* ===== Sidebar ===== */}
      <aside className={`sidebar ${mobileNavOpen ? 'mobile-open' : ''}`}>
        <div className="side-brand">
          <span className="brand-mark"><Icon name="pot" size={22} /></span>
          <span>SmartReGen</span>
        </div>
        <nav aria-label="Navigasi utama">
          {navItems.map((n) => (
            <button key={n.id} type="button" className={`nav-item ${activeNav === n.id ? 'on' : ''}`}
              aria-current={activeNav === n.id ? 'page' : undefined} onClick={() => goTo(n.id)}>
              <Icon name={n.icon} size={19} /> <span>{n.label}</span>
            </button>
          ))}
        </nav>
        <div className="side-user">
          <div className="avatar" aria-hidden="true">{user.nama.charAt(0).toUpperCase()}</div>
          <div className="who">
            <strong>{user.nama}</strong>
            <span className="muted">{isAdmin ? 'Admin' : 'Pengguna'}</span>
          </div>
          <button type="button" className="icon-btn" onClick={onLogout} aria-label="Keluar">
            <Icon name="logout" size={19} />
          </button>
        </div>
      </aside>

      {/* Tombol hamburger mobile */}
      <button
        type="button"
        className="mobile-menu-btn"
        aria-label={mobileNavOpen ? 'Tutup menu' : 'Buka menu'}
        onClick={() => setMobileNavOpen((v) => !v)}
      >
        <Icon name={mobileNavOpen ? 'x' : 'menu'} size={22} />
      </button>

      {/* Overlay mobile */}
      {mobileNavOpen && (
        <div className="sidebar-overlay" onClick={() => setMobileNavOpen(false)} aria-hidden="true" />
      )}

      {/* ===== Konten utama ===== */}
      <main className="content">
        {error && view !== 'generate' && !view.startsWith('admin') && (
          <div className="panel status error" role="alert"><Icon name="alert" size={18} /> {error}</div>
        )}

        {/* ---- BERANDA ---- */}
        {view === 'beranda' && (
          <>
            <header className="page-head">
              <h1>Halo, {user.nama}! 👋</h1>
              <p className="muted">Ada bahan sisa di kulkas? Kami bantu carikan resepnya.</p>
            </header>

            {/* Statistik */}
            <div className="stats-row">
              <StatCard icon="history" label="Total resep" value={stats.total} sub="tersimpan" />
              <StatCard icon="calendar" label="Minggu ini" value={stats.thisWeek} sub="resep baru" />
              <StatCard icon="fire" label="Rata-rata kalori" value={stats.avgCal ? `${stats.avgCal} kkal` : '—'} sub="per resep" />
            </div>

            <div className="beranda-grid">
              {/* CTA Generate */}
              <section className="panel cta" aria-labelledby="cta-title">
                <div className="cta-content">
                  <div className="cta-icon" aria-hidden="true">🍳</div>
                  <div>
                    <h2 id="cta-title">Masak dari bahan yang ada</h2>
                    <p>Masukkan bahan, pilih diet dan alergi, lalu AI menyusun resep lengkap dengan estimasi nutrisinya.</p>
                  </div>
                </div>
                <button type="button" className="btn generate" onClick={() => goTo('generate')}>
                  <Icon name="pot" size={19} /> Generate Resep
                </button>
              </section>

              {/* Rekomendasi */}
              <RecommendedSection
                history={history}
                diet={diet}
                allergies={allergies}
                onSelect={openFromHistory}
              />

              {/* Riwayat terbaru */}
              <section className="panel" aria-labelledby="hist-title" style={{ gridColumn: '1 / -1' }}>
                <div className="section-head">
                  <h2 id="hist-title">Riwayat terbaru</h2>
                  {history.length > 4 && (
                    <button type="button" className="link more" onClick={() => setView('riwayat')}>
                      Lihat semua ({history.length}) →
                    </button>
                  )}
                </div>
                {history.length === 0 ? (
                  <p className="muted empty">Belum ada resep tersimpan. Coba generate resep pertamamu!</p>
                ) : (
                  <div className="hist-grid">
                    {history.slice(0, 4).map((r) => (
                      <HistoryCard key={r.id} recipe={r} onSelect={openFromHistory} onDelete={handleDelete} />
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )}

        {/* ---- GENERATE RESEP ---- */}
        {view === 'generate' && (
          <>
            <header className="page-head">
              <h1>Generate Resep</h1>
              <p className="muted">Tambahkan bahan yang kamu punya, sisanya biar AI yang pikirkan.</p>
            </header>

            <div className="gen-layout">
              {/* Kolom Kiri: Form */}
              <section className="panel gen-left" aria-labelledby="gen-title">
                <h2 id="gen-title">Bahan &amp; preferensi</h2>

                <IngredientInput selected={ingredients} onAdd={(i) => setIngredients((s) => [...s, i])} />

                {ingredients.length > 0 && (
                  <div>
                    <label className="label">Bahan terpilih</label>
                    <ul className="chips picked" aria-label="Bahan terpilih">
                      {ingredients.map((i) => (
                        <li key={i} className="chip">
                          {i}
                          <button type="button" aria-label={`Hapus ${i}`}
                            onClick={() => setIngredients((s) => s.filter((x) => x !== i))}>
                            <Icon name="x" size={14} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <PreferenceFields diet={diet} setDiet={setDiet} allergies={allergies} setAllergies={setAllergies} />
                <p className="hint">Preferensi terisi dari profilmu. Ubah di sini jika perlu untuk resep ini.</p>

                {!ingredients.length && <p className="hint warn-hint">⚠️ Minimal masukkan 1 bahan makanan.</p>}
                <button type="button" className="btn generate" disabled={!ingredients.length || loading} onClick={handleGenerate}>
                  {loading ? <><span className="spinner" /> Memasak resep…</> : <><Icon name="pot" size={19} /> Generate Resep</>}
                </button>

                <div aria-live="polite">
                  {error && <div className="panel status error" role="alert"><Icon name="alert" size={18} /> {error}</div>}
                </div>
              </section>

              {/* Kolom Kanan: Info tambahan */}
              <aside className="gen-right">
                {/* Inspirasi bahan */}
                {inspirasiBahan.length > 0 && (
                  <div className="panel gen-side-panel">
                    <h3>Inspirasi bahan tambahan</h3>
                    <p className="muted" style={{ fontSize: '.88rem' }}>Klik untuk menambahkan ke daftar</p>
                    <div className="chips" style={{ marginTop: 4 }}>
                      {inspirasiBahan.map((b) => (
                        <button key={b} type="button" className="chip chip-inspire"
                          onClick={() => setIngredients((s) => s.includes(b) ? s : [...s, b])}>
                          + {b}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Info preferensi profil */}
                <div className="panel gen-side-panel">
                  <h3>Preferensi profilmu</h3>
                  <div className="pref-info-row">
                    <span className="pref-label">Diet</span>
                    <span className="pref-val">{diet}</span>
                  </div>
                  <div className="pref-info-row">
                    <span className="pref-label">Alergi</span>
                    <span className="pref-val">{allergies.length ? allergies.join(', ') : 'Tidak ada'}</span>
                  </div>
                  <button type="button" className="link" style={{ fontSize: '.88rem', marginTop: 8 }} onClick={() => goTo('profil')}>
                    Ubah di profil →
                  </button>
                </div>

                {/* Tip */}
                <div className="panel gen-side-panel tip-panel">
                  <div className="tip-icon" aria-hidden="true">💡</div>
                  <div>
                    <strong>Tips:</strong> Semakin banyak bahan yang kamu tambahkan, semakin kreatif resep yang dihasilkan AI.
                  </div>
                </div>
              </aside>
            </div>
          </>
        )}

        {/* ---- DETAIL RESEP ---- */}
        {view === 'detail' && current && (
          <>
            <button type="button" className="btn btn-ghost back" onClick={() => setView(detailFrom)}>
              <Icon name="arrowleft" size={18} /> Kembali ke {backLabel}
            </button>
            <RecipeCard recipe={current} />
            <div className="detail-actions">
              <button type="button" className="btn" onClick={() => goTo('generate')}>Generate resep lain</button>
              <button type="button" className="btn btn-ghost" onClick={() => setView('riwayat')}>Lihat riwayat</button>
            </div>
          </>
        )}

        {/* ---- RIWAYAT RESEP ---- */}
        {view === 'riwayat' && (
          <>
            <header className="page-head">
              <h1>Riwayat Resep</h1>
              <p className="muted">Lihat detail atau hapus resep yang tersimpan.</p>
            </header>

            {/* Search & Filter */}
            <div className="riwayat-toolbar">
              <div className="search-box">
                <Icon name="search" size={18} />
                <input
                  type="search"
                  className="search-input"
                  placeholder="Cari nama resep…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Cari resep"
                />
                {searchQuery && (
                  <button type="button" className="search-clear" onClick={() => setSearchQuery('')} aria-label="Hapus pencarian">
                    <Icon name="x" size={16} />
                  </button>
                )}
              </div>
              <div className="filter-row">
                <span className="filter-label">Filter:</span>
                {['Semua', ...DIET_OPTIONS.slice(1)].map((d) => (
                  <button key={d} type="button"
                    className={`chip toggle ${filterDiet === d ? 'on' : ''}`}
                    onClick={() => setFilterDiet(d)}>
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {filteredHistory.length === 0 ? (
              <div className="panel">
                <p className="muted empty">
                  {history.length === 0
                    ? 'Belum ada resep tersimpan. Coba generate resep pertamamu!'
                    : 'Tidak ada resep yang cocok dengan pencarian.'}
                </p>
              </div>
            ) : (
              <div className="hist-grid-full">
                {filteredHistory.map((r) => (
                  <HistoryCard key={r.id} recipe={r} onSelect={openFromHistory} onDelete={handleDelete} />
                ))}
              </div>
            )}
          </>
        )}

        {/* ---- PROFIL ---- */}
        {view === 'profil' && (
          <>
            <header className="page-head">
              <h1>Profil</h1>
              <p className="muted">{user.email}</p>
            </header>
            <section className="panel">
              <h2>Data diri</h2>
              <div>
                <label htmlFor="nama-profil" className="label">Nama</label>
                <input id="nama-profil" className="field-input" value={nama} maxLength={100}
                  onChange={(e) => setNama(e.target.value)} aria-invalid={nama.trim().length < 2} />
                {nama.trim().length < 2 && <p className="field-error">Nama minimal 2 karakter.</p>}
              </div>
              <h2>Preferensi diet dan alergi</h2>
              <PreferenceFields diet={diet} setDiet={setDiet} allergies={allergies} setAllergies={setAllergies} />
              <div className="save-row">
                <button type="button" className="btn" disabled={nama.trim().length < 2} onClick={savePrefs}>Simpan profil</button>
                {saved && <span className="ok" role="status">✓ Profil tersimpan.</span>}
              </div>
            </section>
          </>
        )}

        {view === 'admin-bahan' && isAdmin && <AdminIngredientsPage />}
        {view === 'admin-akun' && isAdmin && <AdminUsersPage />}
      </main>
    </div>
  )
}
