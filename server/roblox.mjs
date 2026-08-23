const SEED_UNIVERSE_IDS = [994732206, 1686885941, 383310974, 703124385, 66654135, 245662005, 2440500124, 111958650, 2619619496, 1359573625]
const BASE = 'https://games.roblox.com/v1'
const THUMBNAILS = 'https://thumbnails.roblox.com/v1'
const CACHE_TTL = 15 * 60 * 1000
const MAX_CATALOG_IDS = 500
const SOURCE_BUDGET = 110
const CRAWL_DEPTH = 3
let memoryCache = null

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'RollQuest/2.0 (+Roblox experience discovery)' },
    signal: AbortSignal.timeout(12_000),
  })
  if (!response.ok) throw new Error(`Roblox API ${response.status}`)
  return response.json()
}

function chunks(items, size) {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size))
}

async function batch(ids, makeUrl, size = 50) {
  const responses = await Promise.all(chunks(ids, size).map(group => fetchJson(makeUrl(group.join(',')))))
  return responses.flatMap(response => response.data || [])
}

async function mapLimit(items, limit, mapper) {
  const results = new Array(items.length)
  let cursor = 0
  async function worker() {
    while (cursor < items.length) {
      const index = cursor++
      try { results[index] = { status: 'fulfilled', value: await mapper(items[index]) } }
      catch (reason) { results[index] = { status: 'rejected', reason } }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}

async function crawlRecommendationGraph() {
  const discovered = new Set(SEED_UNIVERSE_IDS)
  let frontier = [...SEED_UNIVERSE_IDS]
  let sourcesScanned = 0
  let depthReached = 0

  for (let depth = 0; depth < CRAWL_DEPTH && frontier.length && discovered.size < MAX_CATALOG_IDS && sourcesScanned < SOURCE_BUDGET; depth++) {
    const sources = frontier.slice(0, SOURCE_BUDGET - sourcesScanned)
    const responses = await mapLimit(sources, 7, id => fetchJson(`${BASE}/games/recommendations/game/${id}?maxRows=50`))
    const nextFrontier = []
    for (const response of responses) {
      if (response.status !== 'fulfilled') continue
      for (const game of response.value.games || []) {
        if (game.isSponsored || discovered.has(game.universeId)) continue
        discovered.add(game.universeId)
        nextFrontier.push(game.universeId)
        if (discovered.size >= MAX_CATALOG_IDS) break
      }
    }
    sourcesScanned += sources.length
    depthReached = depth + 1
    frontier = nextFrontier
  }
  return { ids: [...discovered], sourcesScanned, depthReached }
}

function cleanName(name = '') {
  return name.replace(/^\s*(?:\[[^\]]+\]|[^\p{L}\p{N}]+)\s*/u, '').trim() || name
}

function deriveGenres(game) {
  const source = `${game.name} ${game.description} ${game.genre_l1} ${game.genre_l2}`.toLowerCase()
  const rules = {
    RPG: ['rpg', 'role-playing', 'level up'], Adventure: ['adventure', 'explore', 'quest'], Action: ['action', 'battle', 'combat'],
    Fighting: ['fighting', 'battleground', 'pvp'], Anime: ['anime', 'jujutsu', 'ninja', 'fruit'], Simulator: ['simulator', 'simulation', 'tycoon'],
    Strategy: ['strategy', 'tactical'], 'Tower Defense': ['tower defense'], Horror: ['horror', 'scary'], Survival: ['survival', 'survive'],
    FPS: ['shooter', 'fps', 'gun'], Racing: ['racing', 'race', 'vehicle'], Obby: ['obby', 'platformer'], Puzzle: ['puzzle', 'escape'],
    Social: ['social', 'hangout', 'communication'], Roleplay: ['roleplay', 'role-play', 'avatar sim'], Sandbox: ['sandbox', 'open world'],
    Story: ['story', 'narrative'], Competitive: ['competitive', 'pvp', 'deathmatch'], Casual: ['casual', 'pet care', 'life'],
  }
  const matches = Object.entries(rules).filter(([, terms]) => terms.some(term => source.includes(term))).map(([genre]) => genre)
  if (!matches.length) matches.push(game.genre_l1 ? game.genre_l1.replace(' & ', ' / ') : 'Other')
  return [...new Set(matches)].slice(0, 6)
}

function normalize(detail, vote, thumbnail) {
  const totalVotes = (vote?.upVotes || 0) + (vote?.downVotes || 0)
  return {
    id: detail.id,
    placeId: detail.rootPlaceId,
    name: cleanName(detail.name),
    developer: detail.creator?.name || 'Unknown creator',
    description: detail.description || 'Buka Roblox untuk melihat detail pengalaman ini.',
    genres: deriveGenres(detail),
    genrePrimary: detail.genre_l1 || detail.genre || 'Other',
    genreSecondary: detail.genre_l2 || '',
    playing: detail.playing || 0,
    visits: detail.visits || 0,
    favorites: detail.favoritedCount || 0,
    upVotes: vote?.upVotes || 0,
    downVotes: vote?.downVotes || 0,
    rating: totalVotes ? Math.round((vote.upVotes / totalVotes) * 100) : 0,
    created: detail.created,
    updated: detail.updated,
    maxPlayers: detail.maxPlayers || 0,
    price: detail.price,
    image: thumbnail?.state === 'Completed' ? thumbnail.imageUrl : null,
    robloxUrl: `https://www.roblox.com/games/${detail.rootPlaceId}`,
  }
}

async function buildCatalog() {
  const graph = await crawlRecommendationGraph()
  const ids = graph.ids.slice(0, MAX_CATALOG_IDS)
  if (ids.length <= SEED_UNIVERSE_IDS.length) throw new Error('Roblox recommendation graph tidak merespons')

  const [details, votes, thumbnails] = await Promise.all([
    batch(ids, value => `${BASE}/games?universeIds=${value}`, 50),
    batch(ids, value => `${BASE}/games/votes?universeIds=${value}`, 50),
    batch(ids, value => `${THUMBNAILS}/games/icons?universeIds=${value}&returnPolicy=PlaceHolder&size=512x512&format=Webp&isCircular=false`, 100),
  ])
  const voteMap = new Map(votes.map(item => [item.id, item]))
  const thumbnailMap = new Map(thumbnails.map(item => [item.targetId, item]))
  const games = details
    .filter(game => !game.isContentRestricted && game.rootPlaceId && game.playing > 0)
    .map(game => normalize(game, voteMap.get(game.id), thumbnailMap.get(game.id)))
    .filter(game => game.image && game.upVotes + game.downVotes >= 25)
    .sort((a, b) => b.playing - a.playing)

  return {
    games,
    meta: {
      source: 'Roblox public APIs',
      strategy: 'recommendation-graph',
      refreshedAt: new Date().toISOString(),
      count: games.length,
      seedCount: SEED_UNIVERSE_IDS.length,
      sourcesScanned: graph.sourcesScanned,
      crawlDepth: graph.depthReached,
      refreshAfterSeconds: CACHE_TTL / 1000,
    },
  }
}

export async function getCatalog() {
  if (memoryCache && Date.now() - memoryCache.cachedAt < CACHE_TTL) return memoryCache.value
  try {
    const value = await buildCatalog()
    memoryCache = { cachedAt: Date.now(), value }
    return value
  } catch (error) {
    if (memoryCache) return { ...memoryCache.value, meta: { ...memoryCache.value.meta, stale: true } }
    throw error
  }
}
