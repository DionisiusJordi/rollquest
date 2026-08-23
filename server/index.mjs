import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getCatalog } from './roblox.mjs'

const app = express()
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const port = Number(process.env.PORT || 4173)

app.disable('x-powered-by')
app.get('/api/roblox/catalog', async (_req, res) => {
  try {
    const catalog = await getCatalog()
    res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=900').json(catalog)
  } catch (error) {
    res.status(503).json({ error: 'Roblox catalog sedang tidak tersedia', detail: error.message })
  }
})
app.use(express.static(path.join(root, 'dist'), { maxAge: '1h', immutable: false }))
app.get('*path', (_req, res) => res.sendFile(path.join(root, 'dist', 'index.html')))
app.listen(port, () => console.log(`RollQuest running at http://localhost:${port}`))
