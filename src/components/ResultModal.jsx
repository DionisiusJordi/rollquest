import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ExternalLink, Heart, RefreshCw, Sparkles, Star, Users, X } from 'lucide-react'
import { getReasons, rarity, rarityStyle } from '../lib/recommendation.js'

const compact = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 })
const stages = [
  ['Membaca vibe kamu…', 'Mencari kecocokan genre'],
  ['Menyaring noise…', 'Memeriksa rating dan aktivitas'],
  ['Mengocok kapsul…', 'Weighted randomness sedang bekerja'],
  ['Ketemu satu!', 'Menyiapkan hasil roll'],
]

const gachaBalls = [
  { color: 'from-cyan-200 to-cyan-500', left: 17, delay: 0, drift: 28 },
  { color: 'from-rose-200 to-rose-500', left: 41, delay: .12, drift: -24 },
  { color: 'from-amber-200 to-amber-500', left: 65, delay: .24, drift: 20 },
  { color: 'from-violet-200 to-violet-600', left: 27, delay: .34, drift: -18 },
  { color: 'from-emerald-200 to-emerald-500', left: 54, delay: .45, drift: 25 },
  { color: 'from-blue-200 to-blue-600', left: 74, delay: .56, drift: -22 },
  { color: 'from-fuchsia-200 to-fuchsia-600', left: 10, delay: .67, drift: 18 },
  { color: 'from-orange-200 to-orange-500', left: 46, delay: .78, drift: -28 },
]

export default function ResultModal({ game, rolling, preferences, history, similarTo, favorite, onFavorite, onClose, onRollAgain, onSimilar }) {
  const reduceMotion = useReducedMotion()
  const [revealed, setRevealed] = useState(() => !rolling || reduceMotion)
  const [stage, setStage] = useState(0)

  useEffect(() => {
    if (!rolling || reduceMotion) return undefined
    const stageTimer = setInterval(() => setStage(value => Math.min(value + 1, stages.length - 1)), 380)
    const revealTimer = setTimeout(() => setRevealed(true), 1550)
    return () => { clearInterval(stageTimer); clearTimeout(revealTimer) }
  }, [game?.id, rolling, reduceMotion])

  if (!game) return null
  const tier = rarity(game)
  const reasons = getReasons(game, preferences, history, similarTo)

  return (
    <motion.div className="fixed inset-0 z-[200] grid place-items-center bg-[#050610]/85 p-3 backdrop-blur-xl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={event => event.target === event.currentTarget && onClose()}>
      <motion.div role="dialog" aria-modal="true" aria-label={revealed ? `Hasil roll: ${game.name}` : 'Gacha sedang berjalan'} initial={{ opacity: 0, scale: .9, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: .94 }} transition={{ type: 'spring', stiffness: 210, damping: 22 }} className="glass relative max-h-[94vh] w-full max-w-5xl overflow-auto rounded-[2rem] shadow-2xl shadow-violet-950/50">
        <button onClick={onClose} className="absolute right-4 top-4 z-20 grid size-10 cursor-pointer place-items-center rounded-full border border-white/10 bg-black/40 text-slate-300 backdrop-blur hover:bg-white/10" aria-label="Tutup"><X size={18} /></button>
        <AnimatePresence mode="wait">
          {!revealed ? (
            <motion.div key="rolling" exit={{ opacity: 0, scale: .9 }} className="soft-grid flex min-h-[560px] flex-col items-center justify-center overflow-hidden p-8 text-center">
              <div className="relative mb-10 h-52 w-48" aria-hidden="true">
                <div className="absolute inset-x-3 top-0 h-10 rounded-t-[2.5rem] border border-white/15 bg-[#292c3a] shadow-lg" />
                <div className="absolute inset-x-5 bottom-7 top-7 overflow-hidden rounded-t-[4.5rem] rounded-b-2xl border-2 border-white/18 bg-gradient-to-b from-white/12 to-violet-500/8 shadow-[inset_0_0_35px_rgba(255,255,255,.08),0_0_50px_rgba(99,102,241,.18)] backdrop-blur-sm">
                  <div className="absolute inset-0 bg-gradient-to-br from-white/12 via-transparent to-transparent" />
                  {gachaBalls.map((ball, index) => <motion.span key={ball.left} className={`absolute bottom-2 size-10 rounded-full border border-white/35 bg-gradient-to-br ${ball.color} shadow-[inset_-5px_-6px_9px_rgba(0,0,0,.25),inset_4px_4px_6px_rgba(255,255,255,.35),0_5px_10px_rgba(0,0,0,.25)]`} style={{ left: `${ball.left}%` }} animate={{ x: [0, ball.drift, -ball.drift * .65, 0], y: [0, -80 - (index % 3) * 18, -22, -112 + (index % 2) * 22, 0], rotate: [0, 140, 260, 360], scale: [1, .94, 1.05, 1] }} transition={{ duration: 1.45 + (index % 3) * .18, delay: ball.delay, repeat: Infinity, ease: 'easeInOut' }} />)}
                </div>
                <div className="absolute inset-x-1 bottom-0 h-10 rounded-xl border border-white/12 bg-[#252733] shadow-xl"><motion.div animate={{ rotate: [0, 18, -18, 0] }} transition={{ duration: .7, repeat: Infinity }} className="absolute left-1/2 top-1/2 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-violet-300/60 bg-violet-600 text-xs">✦</motion.div></div>
              </div>
              <p className="text-[10px] font-extrabold uppercase tracking-[.22em] text-violet-300">Rolling the machine</p>
              <motion.h2 key={stage} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} className="mt-3 font-display text-3xl font-bold sm:text-4xl">{stages[stage][0]}</motion.h2>
              <p className="mt-3 text-sm text-slate-400">{stages[stage][1]}</p>
              <button onClick={() => setRevealed(true)} className="mt-10 cursor-pointer text-xs font-bold text-slate-500 underline decoration-slate-700 underline-offset-4 hover:text-white">Lewati animasi</button>
            </motion.div>
          ) : (
            <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid min-h-[570px] lg:grid-cols-[.95fr_1.05fr]">
              <div className="relative min-h-[320px] overflow-hidden bg-slate-900 lg:min-h-full">
                <motion.img initial={{ scale: 1.12 }} animate={{ scale: 1 }} transition={{ duration: .7 }} src={game.image} alt={`Thumbnail ${game.name}`} className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d0f1d] via-transparent to-black/15 lg:bg-gradient-to-r lg:from-transparent lg:to-[#0d0f1d]" />
                <motion.span initial={{ scale: 0, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: .15, type: 'spring' }} className={`absolute bottom-5 left-5 rounded-full border px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.16em] backdrop-blur-lg ${rarityStyle[tier]}`}>✦ {tier} discovery</motion.span>
              </div>
              <div className="self-center p-6 sm:p-10 lg:pl-5 lg:pr-12">
                <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-violet-300">The gacha picked</p>
                <h2 className="mt-3 font-display text-4xl font-bold leading-none tracking-tight sm:text-5xl">{game.name}</h2>
                <p className="mt-2 text-xs text-slate-500">by {game.developer}</p>
                <div className="mt-5 flex flex-wrap gap-2">{game.genres.map(genre => <span key={genre} className="rounded-lg bg-white/6 px-2.5 py-1 text-[10px] font-semibold text-slate-300">{genre}</span>)}</div>
                <div className="mt-6 flex gap-5 border-y border-white/8 py-4 text-xs text-slate-400"><span className="flex items-center gap-1.5"><Star size={14} className="fill-amber-300 text-amber-300" /><b className="text-white">{game.rating}%</b></span><span className="flex items-center gap-1.5"><Users size={14} className="text-emerald-300" /><b className="text-white">{compact.format(game.playing)}</b> bermain</span></div>
                <div className="mt-5 rounded-2xl border border-violet-400/12 bg-violet-400/6 p-4"><p className="flex items-center gap-2 text-xs font-bold"><Sparkles size={14} className="text-violet-300" /> Kenapa game ini?</p><ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-slate-400">{reasons.map(reason => <li key={reason}>· {reason}</li>)}</ul></div>
                <div className="mt-6 flex flex-wrap gap-2"><motion.a whileTap={{ scale: .96 }} href={game.robloxUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-xs font-extrabold text-white hover:bg-emerald-400">Main di Roblox <ExternalLink size={14} /></motion.a><button onClick={() => onFavorite(game.id)} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-3 text-xs font-bold ${favorite ? 'border-rose-400/30 bg-rose-400/12 text-rose-200' : 'border-white/10 bg-white/5 text-slate-300'}`}><Heart size={14} fill={favorite ? 'currentColor' : 'none'} /> {favorite ? 'Tersimpan' : 'Favorit'}</button><button onClick={() => onRollAgain(similarTo)} className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-xs font-bold text-slate-300"><RefreshCw size={14} /> Roll lagi</button></div>
                <button onClick={() => onSimilar(game)} className="mt-4 cursor-pointer text-[11px] font-bold text-violet-300 hover:text-violet-200">✦ Gacha game yang mirip</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )
}
