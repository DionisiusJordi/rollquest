export const GENRES = ['Adventure','RPG','Action','Fighting','Anime','Simulator','Strategy','Tower Defense','Horror','Survival','FPS','Racing','Obby','Puzzle','Social','Roleplay','Sandbox','Story','Competitive','Casual']

export const MODES = [
  { id: 'normal', label: 'Smart Mix', emoji: '✦', hint: 'Seimbang & personal' },
  { id: 'lucky', label: 'Lucky', emoji: '☘', hint: 'Rating terbaik' },
  { id: 'hidden', label: 'Hidden Gem', emoji: '◇', hint: 'Kecil tapi keren' },
  { id: 'new', label: 'Fresh Finds', emoji: '⚡', hint: 'Baru & ter-update' },
  { id: 'chaos', label: 'Chaos', emoji: '≈', hint: 'Kejutan total' },
]

export function rarity(game) {
  if (game.playing < 1000 && game.rating >= 90) return 'mythic'
  if (game.playing < 5000 && game.rating >= 86) return 'legendary'
  if (game.playing < 18000 && game.rating >= 82) return 'epic'
  if (game.playing < 60000 && game.rating >= 78) return 'rare'
  return 'common'
}

export const rarityStyle = {
  common: 'border-white/15 bg-white/8 text-slate-300',
  rare: 'border-cyan-400/30 bg-cyan-400/10 text-cyan-200',
  epic: 'border-violet-400/35 bg-violet-400/12 text-violet-200',
  legendary: 'border-amber-400/35 bg-amber-400/12 text-amber-200',
  mythic: 'border-rose-400/35 bg-rose-400/12 text-rose-200',
}

const daysSince = date => Math.max(0, (Date.now() - new Date(date).getTime()) / 86_400_000)

function score(game, preferences, recentIds, similarTo) {
  if (preferences.mode === 'chaos') return 10 + Math.random() * 15
  const matches = preferences.genres.filter(genre => game.genres.includes(genre)).length
  let value = 18 + matches * 19 + game.rating * 0.25 + Math.min(12, Math.log10(game.playing + 1) * 2)
  value += Math.max(0, 10 - daysSince(game.updated) / 10)
  if (preferences.mode === 'lucky') value += game.rating * 0.42 + Math.log10(game.visits + 1) * 1.8
  if (preferences.mode === 'hidden') value += Math.max(0, 38 - Math.log10(game.playing + 1) * 7) + game.rating * 0.2
  if (preferences.mode === 'new') value += Math.max(0, 45 - daysSince(game.updated) * 0.65) + Math.max(0, 18 - daysSince(game.created) / 30)
  const recentIndex = recentIds.indexOf(game.id)
  if (recentIndex >= 0) value *= 0.2 + recentIndex * 0.05
  if (similarTo) {
    value += game.genres.filter(genre => similarTo.genres.includes(genre)).length * 24
    const playerRatio = Math.min(game.playing, similarTo.playing) / Math.max(1, Math.max(game.playing, similarTo.playing))
    value += playerRatio * 10
  }
  return Math.max(1, value)
}

export function getCandidates(games, preferences, recentIds = [], similarTo = null) {
  const filtered = games.filter(game => game.id !== similarTo?.id)
    .filter(game => preferences.mode === 'chaos' || !preferences.genres.length || game.genres.some(genre => preferences.genres.includes(genre)))
    .filter(game => preferences.mode === 'chaos' || game.rating >= preferences.rating)
    .filter(game => {
      if (preferences.crowd === 'any' || preferences.mode === 'chaos') return true
      if (preferences.crowd === 'small') return game.playing < 5000
      if (preferences.crowd === 'medium') return game.playing >= 5000 && game.playing < 50000
      if (preferences.crowd === 'popular') return game.playing >= 50000
      return true
    })
    .filter(game => !preferences.noRepeats || !recentIds.slice(0, 12).includes(game.id))
  if (filtered.length) return filtered
  return games.filter(game => game.id !== similarTo?.id && (!preferences.genres.length || game.genres.some(genre => preferences.genres.includes(genre))))
}

export function weightedPick(games, preferences, recentIds, similarTo) {
  const candidates = getCandidates(games, preferences, recentIds, similarTo)
  if (!candidates.length) return null
  const weighted = candidates.map(game => ({ game, weight: Math.pow(score(game, preferences, recentIds, similarTo), 2.15) }))
  let roll = Math.random() * weighted.reduce((sum, item) => sum + item.weight, 0)
  for (const item of weighted) { roll -= item.weight; if (roll <= 0) return item.game }
  return weighted.at(-1).game
}

export function getReasons(game, preferences, history, similarTo) {
  const reasons = []
  const matches = preferences.genres.filter(genre => game.genres.includes(genre))
  if (similarTo) reasons.push(`Punya vibe ${game.genres.filter(genre => similarTo.genres.includes(genre)).slice(0, 2).join(' + ')} seperti ${similarTo.name}`)
  if (matches.length) reasons.push(`Cocok dengan pilihan ${matches.slice(0, 3).join(' + ')}`)
  if (game.rating >= 88) reasons.push(`${game.rating}% respons komunitas positif`)
  if (game.playing < 12000) reasons.push('Komunitas lebih kecil yang layak ditemukan')
  if (daysSince(game.updated) < 30) reasons.push('Baru saja mendapat update')
  if (!history.includes(game.id)) reasons.push('Belum pernah muncul di roll kamu')
  return reasons.length ? reasons.slice(0, 4) : ['Wildcard pilihan mesin untuk memperluas selera kamu']
}
