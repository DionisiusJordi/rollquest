import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowUp, Dices, Gamepad2, Heart, History, Library, RefreshCw, Search, Sparkles, Wifi, WifiOff, X } from 'lucide-react'
import GameCard from './components/GameCard.jsx'
import ResultModal from './components/ResultModal.jsx'
import { useCatalog } from './hooks/useCatalog.js'
import { GENRES, MODES, getCandidates, weightedPick } from './lib/recommendation.js'

const USER_KEY = 'rollquest-user-v2'
const defaultPreferences = { genres: [], mode: 'normal', rating: 70, crowd: 'any', noRepeats: true }

function readUser() {
  try {
    const saved = JSON.parse(localStorage.getItem(USER_KEY))
    if (saved) return saved
    const legacy = JSON.parse(localStorage.getItem('rollquest-state-v1'))
    if (legacy) return { favorites: legacy.favorites || [], history: (legacy.history || []).map(item => item.id), preferences: { ...defaultPreferences, genres: legacy.genres || [], mode: legacy.mode || 'normal', rating: Number(legacy.rating || 70), crowd: legacy.players || 'any', noRepeats: legacy.noRepeats ?? true } }
  } catch { /* use defaults */ }
  return { favorites: [], history: [], preferences: defaultPreferences }
}

function Brand() {
  return <span className="flex items-center gap-2.5 font-display text-lg font-bold"><span className="grid size-8 place-items-center rounded-md bg-white text-sm text-[#111214]">R</span><span>RollQuest</span></span>
}

function SectionTitle({ eyebrow, title, copy, action }) {
  return <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ type: 'spring', stiffness: 120, damping: 18 }} className="mb-7 flex items-end justify-between gap-6"><div><p className="text-[10px] font-extrabold uppercase tracking-[.14em] text-slate-500">{eyebrow}</p><h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>{copy && <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">{copy}</p>}</div>{action}</motion.div>
}

function SkeletonGrid() {
  return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="animate-pulse overflow-hidden rounded-2xl border border-white/6 bg-white/4"><div className="aspect-[16/10] bg-white/7" /><div className="space-y-3 p-4"><div className="h-5 w-2/3 rounded bg-white/8" /><div className="h-3 w-1/3 rounded bg-white/6" /></div></div>)}</div>
}

export default function App() {
  const [initial] = useState(() => readUser())
  const [preferences, setPreferences] = useState(initial.preferences || defaultPreferences)
  const [favorites, setFavorites] = useState(initial.favorites || [])
  const [history, setHistory] = useState(initial.history || [])
  const [page, setPage] = useState('discover')
  const [selectedGame, setSelectedGame] = useState(null)
  const [rolling, setRolling] = useState(false)
  const [similarTo, setSimilarTo] = useState(null)
  const [modalKey, setModalKey] = useState(0)
  const [toast, setToast] = useState('')
  const [search, setSearch] = useState('')
  const [hasScrolled, setHasScrolled] = useState(false)
  const [navVisible, setNavVisible] = useState(true)
  const lastScrollY = useRef(0)
  const { games, meta, loading, refreshing, error, refresh, hasCache } = useCatalog()

  useEffect(() => { localStorage.setItem(USER_KEY, JSON.stringify({ preferences, favorites, history })) }, [preferences, favorites, history])
  useEffect(() => { if (!toast) return undefined; const timer = setTimeout(() => setToast(''), 2500); return () => clearTimeout(timer) }, [toast])
  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY
      setHasScrolled(currentY > 180)
      if (currentY < 80) setNavVisible(true)
      else if (currentY > lastScrollY.current + 8) setNavVisible(false)
      else if (currentY < lastScrollY.current - 8) setNavVisible(true)
      lastScrollY.current = currentY
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const filteredBySearch = useMemo(() => games.filter(game => !search || `${game.name} ${game.developer} ${game.genres.join(' ')}`.toLowerCase().includes(search.toLowerCase())), [games, search])
  const recentIds = history.slice(0, 20)
  const candidates = getCandidates(games, preferences, recentIds)
  const trending = useMemo(() => [...filteredBySearch].sort((a, b) => b.playing - a.playing).slice(0, 9), [filteredBySearch])
  const hiddenGems = useMemo(() => [...games].filter(game => game.rating >= 80).sort((a, b) => (b.rating - Math.log10(b.playing + 1) * 4) - (a.rating - Math.log10(a.playing + 1) * 4)).slice(0, 6), [games])
  const fresh = useMemo(() => [...games].sort((a, b) => new Date(b.updated) - new Date(a.updated)).slice(0, 6), [games])
  const collection = favorites.map(id => games.find(game => game.id === id)).filter(Boolean)
  const historyGames = history.map(id => games.find(game => game.id === id)).filter(Boolean)

  const toggleGenre = genre => setPreferences(current => ({ ...current, genres: current.genres.includes(genre) ? current.genres.filter(item => item !== genre) : [...current.genres, genre] }))
  const toggleFavorite = id => {
    const exists = favorites.includes(id)
    setFavorites(current => exists ? current.filter(item => item !== id) : [id, ...current])
    setToast(exists ? 'Dihapus dari collection' : 'Disimpan ke collection ♡')
  }
  const doRoll = target => {
    if (!games.length) { setToast('Katalog belum siap. Coba refresh sebentar lagi.'); return }
    const picked = weightedPick(games, preferences, recentIds, target || null)
    if (!picked) { setToast('Belum ada game yang cocok. Longgarkan filter dulu.'); return }
    setSimilarTo(target || null)
    setSelectedGame(picked)
    setRolling(true)
    setModalKey(current => current + 1)
    setHistory(current => [picked.id, ...current.filter(id => id !== picked.id)].slice(0, 40))
  }
  const openGame = game => { setSimilarTo(null); setSelectedGame(game); setRolling(false); setModalKey(current => current + 1) }

  const navigate = next => { setPage(next); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const scrollToMachine = () => document.getElementById('gacha-machine')?.scrollIntoView({ behavior: 'smooth', block: 'center' })

  return (
    <div className="min-h-screen overflow-hidden bg-ink text-white selection:bg-violet-500/40">
      <motion.header initial={false} animate={{ y: navVisible ? 0 : -82, opacity: navVisible ? 1 : .92 }} transition={{ type: 'spring', stiffness: 260, damping: 28, mass: .75 }} className={`fixed inset-x-0 top-0 z-[100] isolate border-b border-[#2c2d30] bg-[#191a1d] ${hasScrolled ? 'shadow-lg shadow-black/35' : ''}`}>
        <div className="shell flex h-18 items-center gap-8">
          <button onClick={() => navigate('discover')} className="cursor-pointer"><Brand /></button>
          <nav className="ml-auto hidden items-center gap-1 sm:flex" aria-label="Navigasi utama">
            {[['discover','Discover',Sparkles],['collection','Collection',Library],['history','History',History]].map(([id,label,Icon]) => <button key={id} onClick={() => navigate(id)} className={`flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${page === id ? 'bg-white/9 text-white' : 'text-slate-500 hover:text-white'}`}><Icon size={14} />{label}{id === 'collection' && favorites.length > 0 && <span className="rounded-full bg-violet-500 px-1.5 text-[9px]">{favorites.length}</span>}</button>)}
          </nav>
          <button onClick={() => setToast('OAuth Roblox akan memakai PKCE/backend aman—tidak pernah meminta cookie atau password.')} className="ml-auto flex cursor-pointer items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-[10px] font-bold text-slate-300 sm:ml-0"><span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_9px_#34d399]" /> Guest</button>
        </div>
      </motion.header>

      {page === 'discover' ? <main>
        <section className="hero-cover grain relative flex min-h-[650px] items-center overflow-hidden border-b border-[#2b2c30] pt-18">
          <div className="absolute inset-0 bg-gradient-to-r from-[#111214]/20 to-[#111214]/5" />
          <div className="shell relative z-10 py-24">
            <motion.p initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} className="text-xs font-bold text-slate-300">Temukan experience berikutnya</motion.p>
            <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .08, type: 'spring' }} className="mt-4 max-w-2xl font-display text-5xl font-bold leading-[1.02] tracking-[-.045em] sm:text-6xl lg:text-7xl">Stop scrolling.<br /><span className="text-gradient">Start discovering.</span></motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .2 }} className="mt-7 max-w-lg text-sm leading-7 text-slate-300 sm:text-base">Pilih vibe-mu, gacha, dan temukan game Roblox yang mungkin tidak pernah muncul di radar kamu.</motion.p>
            <motion.button whileHover={{ y: -2 }} whileTap={{ scale: .97 }} onClick={scrollToMachine} className="mt-8 flex cursor-pointer items-center rounded-xl bg-[#335fff] px-5 py-3.5 text-xs font-extrabold text-white shadow-lg shadow-blue-950/25">Mulai pilih game</motion.button>
            <div className="mt-12 flex gap-8 text-[10px] uppercase tracking-wider text-slate-500"><span><b className="block font-display text-lg text-white">{meta?.count || '—'}</b>Live games</span><span><b className="block font-display text-lg text-white">5</b>Discovery modes</span><span><b className="block font-display text-lg text-white">15m</b>Auto refresh</span></div>
          </div>
        </section>

        <section id="gacha-machine" className="shell py-20 sm:py-24">
          <SectionTitle eyebrow="01 · Tune your roll" title="Lagi pengen main apa?" copy="Pilih beberapa genre atau langsung roll. Semakin sedikit langkah, semakin cepat kamu menemukan sesuatu yang seru." action={preferences.genres.length > 0 && <button onClick={() => setPreferences(current => ({ ...current, genres: [] }))} className="cursor-pointer text-xs font-bold text-slate-500 hover:text-white">Reset</button>} />
          <div className="flex flex-wrap gap-2.5">{GENRES.map((genre, index) => <motion.button key={genre} initial={{ opacity: 0, scale: .94 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: index * .012 }} whileHover={{ y: -2 }} whileTap={{ scale: .94 }} onClick={() => toggleGenre(genre)} aria-pressed={preferences.genres.includes(genre)} className={`cursor-pointer rounded-lg border px-4 py-2.5 text-[11px] font-bold transition ${preferences.genres.includes(genre) ? 'border-blue-400/60 bg-blue-500/20 text-white shadow-md shadow-blue-950/20' : 'border-[#343539] bg-[#1b1c1f] text-slate-300 hover:bg-[#25262a]'}`}>{preferences.genres.includes(genre) && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="mr-1.5 inline-block text-blue-300">✓</motion.span>}{genre}</motion.button>)}</div>

          <div className="mt-8 grid overflow-hidden rounded-2xl border border-[#33343b] bg-[#171820] shadow-2xl shadow-black/25 lg:grid-cols-[300px_1fr]">
            <aside className="border-b border-white/8 bg-black/15 p-6 lg:border-b-0 lg:border-r">
              <p className="font-display text-sm font-bold">Atur sedikit</p><p className="mt-1 text-[10px] text-slate-600">Opsional—default-nya sudah pintar.</p>
              <label className="mt-6 block text-[9px] font-extrabold uppercase tracking-[.15em] text-slate-500">Minimum rating<select value={preferences.rating} onChange={event => setPreferences(current => ({ ...current, rating: Number(event.target.value) }))} className="mt-2 w-full rounded-xl border border-white/8 bg-white/5 p-3 text-xs text-white"><option value="0">Bebas</option><option value="70">70%+</option><option value="80">80%+</option><option value="90">90%+</option><option value="95">95%+</option></select></label>
              <label className="mt-5 block text-[9px] font-extrabold uppercase tracking-[.15em] text-slate-500">Ukuran komunitas<select value={preferences.crowd} onChange={event => setPreferences(current => ({ ...current, crowd: event.target.value }))} className="mt-2 w-full rounded-xl border border-white/8 bg-white/5 p-3 text-xs text-white"><option value="any">Semua ukuran</option><option value="small">Kecil · &lt;5K</option><option value="medium">Medium · 5K–50K</option><option value="popular">Populer · 50K+</option></select></label>
              <label className="mt-6 flex cursor-pointer items-center justify-between border-t border-white/8 pt-5"><span><b className="block text-[11px]">No repeats</b><small className="text-[9px] text-slate-600">Lewati 12 roll terakhir</small></span><button role="switch" aria-checked={preferences.noRepeats} onClick={() => setPreferences(current => ({ ...current, noRepeats: !current.noRepeats }))} className={`relative h-6 w-11 cursor-pointer rounded-full transition ${preferences.noRepeats ? 'bg-violet-500' : 'bg-white/10'}`}><span className={`absolute top-1 size-4 rounded-full bg-white transition ${preferences.noRepeats ? 'left-6' : 'left-1'}`} /></button></label>
            </aside>
            <div className="soft-grid relative flex min-h-[500px] flex-col p-5 sm:p-7">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-400"><span>{candidates.length} Experience tersedia</span><span className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 ${error ? 'border-amber-400/20 bg-amber-400/8 text-amber-200' : 'border-emerald-400/20 bg-emerald-400/8 text-emerald-200'}`}>{error ? <WifiOff size={10} /> : <Wifi size={10} />}{error ? 'Cached data' : 'Live dari Roblox'}</span></div>
              <div className="mx-auto my-auto text-center">
                <div className="relative mx-auto mb-6 grid size-28 place-items-center rounded-full border border-violet-300/30 bg-[radial-gradient(circle_at_35%_28%,#ede9fe,#8b5cf6_30%,#2e1065_72%)] text-4xl shadow-[0_0_75px_#8b5cf666]"><motion.span animate={{ rotate: [0,8,-8,0], scale: [1,1.08,1] }} transition={{ duration: 3, repeat: Infinity }}>✦</motion.span><span className="absolute -inset-3 animate-pulse-soft rounded-full border border-violet-400/20" /><span className="friendly-orbit absolute -inset-7 rounded-full border border-dashed border-cyan-300/20"><i className="absolute left-1/2 top-0 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_12px_#67e8f9]" /></span><span className="friendly-orbit-reverse absolute -inset-11 rounded-full border border-violet-300/10"><i className="absolute left-1/2 top-0 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-300 shadow-[0_0_10px_#fda4af]" /></span></div>
                <p className="text-[9px] font-extrabold uppercase tracking-[.2em] text-violet-300">Your next game</p><h3 className="mt-2 font-display text-3xl font-bold">Siap mencoba keberuntungan?</h3><p className="mt-3 text-xs text-slate-500">Algoritma memberi arah. Sedikit chaos memberi kejutan.</p>
              </div>
              <div className="mb-4 flex gap-2 overflow-x-auto pb-2 scrollbar-none">{MODES.map(mode => <button key={mode.id} onClick={() => setPreferences(current => ({ ...current, mode: mode.id }))} className={`min-w-max cursor-pointer rounded-xl border px-3 py-2 text-left transition ${preferences.mode === mode.id ? 'border-violet-400/40 bg-violet-400/15' : 'border-white/7 bg-black/10 opacity-60 hover:opacity-100'}`}><span className="mr-2">{mode.emoji}</span><b className="text-[10px]">{mode.label}</b><small className="ml-2 text-[8px] text-slate-500">{mode.hint}</small></button>)}</div>
              <motion.button whileHover={{ y: -2, scale: 1.003 }} whileTap={{ scale: .97 }} onClick={() => doRoll()} disabled={!games.length} className="roll-shimmer group grid w-full cursor-pointer grid-cols-[36px_1fr_36px] items-center rounded-lg bg-[#335fff] px-5 py-4 disabled:cursor-wait disabled:opacity-50"><Dices size={21} className="transition duration-300 group-hover:rotate-45 group-hover:scale-110" /><span><b className="block font-display text-sm tracking-[.08em]">ROLL THE GACHA</b><small className="text-[9px] text-blue-100/70">{preferences.mode === 'chaos' ? 'Anything can happen' : 'Weighted by your vibe'}</small></span><motion.span animate={{ rotate: [0, 20, -10, 0] }} transition={{ duration: 2.8, repeat: Infinity }}><Sparkles size={16} /></motion.span></motion.button>
            </div>
          </div>
        </section>

        <section className="border-y border-[#2b2c30] bg-[#161719] py-20">
          <div className="shell"><SectionTitle eyebrow="Live from Roblox" title="Yang lagi ramai" copy={`Katalog diperbarui otomatis dari graph rekomendasi Roblox${meta?.refreshedAt ? ` · terakhir ${new Date(meta.refreshedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}` : ''}.`} action={<button onClick={refresh} disabled={refreshing} className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-50"><RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> Refresh</button>} />
            <div className="relative mb-7"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Cari game, creator, atau genre…" className="w-full rounded-2xl border border-white/8 bg-white/4 py-3.5 pl-11 pr-11 text-sm placeholder:text-slate-600 sm:max-w-md" />{search && <button onClick={() => setSearch('')} className="absolute left-[min(390px,calc(100%-3rem))] top-1/2 -translate-y-1/2 cursor-pointer text-slate-600"><X size={14} /></button>}</div>
            {loading ? <SkeletonGrid /> : trending.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{trending.map((game,index) => <GameCard key={game.id} game={game} index={index} favorite={favorites.includes(game.id)} onFavorite={toggleFavorite} onOpen={openGame} />)}</div> : <p className="rounded-xl border border-dashed border-white/10 p-12 text-center text-sm text-slate-500">Tidak ada game yang cocok dengan pencarian.</p>}
            {error && <div className="mt-5 flex items-center justify-between rounded-xl border border-amber-400/15 bg-amber-400/6 p-3 text-[10px] text-amber-100"><span>{hasCache ? 'Roblox sedang tidak merespons; menampilkan cache terakhir.' : 'Katalog gagal dimuat.'}</span><button onClick={refresh} className="cursor-pointer font-bold underline">Coba lagi</button></div>}
          </div>
        </section>

        <section className="shell py-20"><SectionTitle eyebrow="Low-key favorites" title="Hidden gems" copy="Rating solid, komunitas lebih kecil, dan peluang besar menemukan sesuatu yang terasa baru." /><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{hiddenGems.map((game,index) => <GameCard key={game.id} game={game} index={index} favorite={favorites.includes(game.id)} onFavorite={toggleFavorite} onOpen={openGame} />)}</div></section>
        <section className="shell pb-24"><SectionTitle eyebrow="Fresh signal" title="Baru di-update" copy="Game yang baru berubah mendapat bobot ekstra di Fresh Finds mode." /><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{fresh.map((game,index) => <GameCard key={game.id} game={game} index={index} favorite={favorites.includes(game.id)} onFavorite={toggleFavorite} onOpen={openGame} />)}</div></section>
      </main> : <main className="shell min-h-[75vh] pb-28 pt-36">
        <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-violet-300">{page === 'collection' ? 'Saved for later' : 'Your journey'}</p><h1 className="mt-3 font-display text-5xl font-bold tracking-tight sm:text-7xl">{page === 'collection' ? 'My collection' : 'Discovery history'}</h1><p className="mt-4 text-sm text-slate-500">{page === 'collection' ? 'Game yang kamu simpan untuk dicoba nanti.' : 'Empat puluh penemuan terakhir, terbaru lebih dulu.'}</p>
        {(page === 'collection' ? collection : historyGames).length ? <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{(page === 'collection' ? collection : historyGames).map((game,index) => <GameCard key={game.id} game={game} index={index} favorite={favorites.includes(game.id)} onFavorite={toggleFavorite} onOpen={openGame} />)}</div> : <div className="mt-12 rounded-xl border border-dashed border-white/10 py-24 text-center"><Gamepad2 className="mx-auto text-slate-400" size={46} /><h2 className="mt-5 font-display text-2xl font-bold">Masih kosong di sini</h2><p className="mt-2 text-sm text-slate-500">Lakukan roll dan mulai perjalanan discovery kamu.</p><button onClick={() => { navigate('discover'); setTimeout(scrollToMachine, 300) }} className="mt-6 cursor-pointer rounded-lg bg-[#335fff] px-5 py-3 text-xs font-bold">Mulai roll</button></div>}
      </main>}

      <footer className="border-t border-white/7 py-9"><div className="shell flex flex-col gap-4 text-[10px] text-slate-600 sm:flex-row sm:items-center"><Brand /><p className="sm:ml-auto">Independent discovery tool. Tidak berafiliasi dengan Roblox Corporation.</p><span>{meta?.count || 0} game · auto-refresh 15 menit</span></div></footer>
      <nav className="fixed inset-x-3 bottom-3 z-30 flex justify-around rounded-2xl border border-white/10 bg-[#101322]/90 p-2 backdrop-blur-xl sm:hidden">{[['discover',Sparkles],['collection',Heart],['history',History]].map(([id,Icon]) => <button key={id} onClick={() => navigate(id)} aria-label={id} className={`grid size-11 cursor-pointer place-items-center rounded-xl ${page === id ? 'bg-violet-500 text-white' : 'text-slate-500'}`}><Icon size={18} /></button>)}</nav>

      <AnimatePresence>{hasScrolled && <motion.button initial={{ opacity: 0, scale: .8, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: .8, y: 12 }} whileHover={{ y: -3 }} whileTap={{ scale: .9 }} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Kembali ke atas" title="Kembali ke atas" className="fixed bottom-22 right-5 z-[90] grid size-11 cursor-pointer place-items-center rounded-full border border-white/12 bg-[#24262b] text-white shadow-xl shadow-black/35 hover:bg-[#335fff] sm:bottom-6 sm:right-7"><ArrowUp size={18} /></motion.button>}</AnimatePresence>

      <AnimatePresence>{selectedGame && <ResultModal key={modalKey} game={selectedGame} rolling={rolling} preferences={preferences} history={history} similarTo={similarTo} favorite={favorites.includes(selectedGame.id)} onFavorite={toggleFavorite} onClose={() => setSelectedGame(null)} onRollAgain={doRoll} onSimilar={doRoll} />}</AnimatePresence>
      <AnimatePresence>{toast && <motion.div initial={{ opacity: 0, y: 40, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 20, x: '-50%' }} className="fixed bottom-20 left-1/2 z-[60] rounded-xl border border-white/10 bg-[#181b2d] px-4 py-3 text-xs font-bold shadow-2xl sm:bottom-6">{toast}</motion.div>}</AnimatePresence>
    </div>
  )
}
