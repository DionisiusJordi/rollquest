import { useCallback, useEffect, useState } from 'react'

const CACHE_KEY = 'rollquest-catalog-v2'

function readCache() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY)) } catch { return null }
}

export function useCatalog() {
  const cached = readCache()
  const [data, setData] = useState(cached)
  const [loading, setLoading] = useState(!cached)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState(null)

  const requestCatalog = useCallback(async () => {
    const response = await fetch('/api/roblox/catalog', { headers: { Accept: 'application/json' } })
    if (!response.ok) throw new Error(`Catalog request failed (${response.status})`)
    const catalog = await response.json()
    if (!Array.isArray(catalog.games) || !catalog.games.length) throw new Error('Catalog Roblox kosong')
    return catalog
  }, [])

  const applyCatalog = useCallback(catalog => {
    setData(catalog)
    localStorage.setItem(CACHE_KEY, JSON.stringify(catalog))
  }, [])

  const load = useCallback(async (manual = false) => {
    manual ? setRefreshing(true) : setLoading(current => current && !data)
    setError(null)
    try {
      applyCatalog(await requestCatalog())
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [applyCatalog, data, requestCatalog])

  useEffect(() => {
    let active = true
    requestCatalog()
      .then(catalog => { if (active) applyCatalog(catalog) })
      .catch(requestError => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [applyCatalog, requestCatalog])

  return { games: data?.games || [], meta: data?.meta, loading, refreshing, error, refresh: () => load(true), hasCache: Boolean(data) }
}
