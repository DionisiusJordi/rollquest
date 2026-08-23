import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { getCatalog } from './server/roblox.mjs'

function robloxCatalogPlugin() {
  return {
    name: 'rollquest-roblox-catalog',
    configureServer(server) {
      server.middlewares.use('/api/roblox/catalog', async (_req, res) => {
        try {
          const catalog = await getCatalog()
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=900')
          res.end(JSON.stringify(catalog))
        } catch (error) {
          res.statusCode = 503
          res.end(JSON.stringify({ error: 'Roblox catalog sedang tidak tersedia', detail: error.message }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), robloxCatalogPlugin()],
  server: { port: 4173 },
})
