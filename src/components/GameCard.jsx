import { motion } from 'motion/react'
import { Heart, Star, Users } from 'lucide-react'
import { rarity, rarityStyle } from '../lib/recommendation.js'

const compact = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 })

export default function GameCard({ game, index = 0, favorite, onFavorite, onOpen }) {
  const tier = rarity(game)
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ delay: Math.min(index * 0.045, 0.25), type: 'spring', stiffness: 140, damping: 18 }}
      whileHover={{ y: -7 }}
      className="group relative overflow-hidden rounded-2xl border border-white/8 bg-[#191a22] shadow-lg shadow-black/10"
    >
      <button onClick={() => onOpen(game)} className="block w-full cursor-pointer text-left" aria-label={`Lihat ${game.name}`}>
        <div className="card-shine relative aspect-[16/10] overflow-hidden bg-[#202124]">
          <img src={game.image} alt={`Thumbnail ${game.name}`} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0d1020] to-transparent" />
          <span className={`absolute left-3 top-3 rounded-full border px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[.14em] backdrop-blur-md ${rarityStyle[tier]}`}>{tier}</span>
        </div>
        <div className="p-4 pt-3">
          <h3 className="truncate font-display text-lg font-bold tracking-tight text-white">{game.name}</h3>
          <p className="mt-1 truncate text-[11px] text-slate-500">by {game.developer}</p>
          <div className="mt-3 flex gap-1.5 overflow-hidden">{game.genres.slice(0, 3).map(genre => <span key={genre} className="whitespace-nowrap rounded-md bg-white/6 px-2 py-1 text-[9px] font-semibold text-slate-300">{genre}</span>)}</div>
          <div className="mt-4 flex items-center gap-4 border-t border-white/7 pt-3 text-[10px] text-slate-400">
            <span className="flex items-center gap-1"><Star size={12} className="fill-amber-300 text-amber-300" /> <b className="text-slate-200">{game.rating}%</b></span>
            <span className="flex items-center gap-1"><Users size={12} className="text-emerald-300" /> <b className="text-slate-200">{compact.format(game.playing)}</b></span>
          </div>
        </div>
      </button>
      <motion.button whileTap={{ scale: .82 }} onClick={() => onFavorite(game.id)} aria-label={favorite ? `Hapus ${game.name} dari favorit` : `Favoritkan ${game.name}`} className={`absolute right-3 top-3 grid size-9 cursor-pointer place-items-center rounded-full border backdrop-blur-md ${favorite ? 'border-rose-300/40 bg-rose-500/80 text-white' : 'border-white/15 bg-black/35 text-white hover:bg-white/20'}`}>
        <Heart size={15} fill={favorite ? 'currentColor' : 'none'} />
      </motion.button>
    </motion.article>
  )
}
