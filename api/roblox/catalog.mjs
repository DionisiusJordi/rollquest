import { getCatalog } from '../../server/roblox.mjs'

export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    return response.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const catalog = await getCatalog()
    response.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600')
    return response.status(200).json(catalog)
  } catch (error) {
    return response.status(503).json({
      error: 'Roblox catalog sedang tidak tersedia',
      detail: error instanceof Error ? error.message : 'Unknown provider error',
    })
  }
}
