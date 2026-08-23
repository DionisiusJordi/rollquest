# RollQuest

Roblox experience discovery gacha berbasis React, Vite, Tailwind CSS, dan Motion. Katalog dibangun otomatis dari public Roblox APIs dan diperbarui setiap 15 menit.

## Menjalankan development

Node.js 20.19+ diperlukan.

```bash
npm install
npm run dev
```

Buka `http://localhost:4173`.

## Production

```bash
npm run build
npm start
```

`npm start` menjalankan server Express yang menyediakan hasil build Vite dan endpoint `/api/roblox/catalog`.

### Deploy ke Vercel

```bash
npx vercel --prod
```

Vercel otomatis membangun frontend Vite dari `dist/`. Endpoint katalog tersedia sebagai Node.js Function di `api/roblox/catalog.mjs` dengan cache CDN 15 menit.

## Cara katalog diperbarui

1. Server merayapi recommendation graph sampai tiga lapisan dari beberapa seed universe lintas genre.
2. ID hasil discovery dideduplikasi dan sponsored entries dihapus.
3. Metadata, votes, dan thumbnail diperkaya secara batch dari Roblox.
4. Restricted, inactive, dan game tanpa quality signal minimum dibuang. Crawler membatasi diri pada 110 sumber dan maksimum 500 universe per refresh agar tetap ramah terhadap rate limit.
5. Hasil disimpan dalam memory cache selama 15 menit.
6. Browser menyimpan snapshot terakhir agar UI tetap berguna ketika Roblox mengalami gangguan sementara.

Roblox tidak menyediakan endpoint Open Cloud stabil untuk mengambil *seluruh* game baru di platform. Karena itu katalog memakai endpoint rekomendasi per-universe yang tercantum dalam dokumentasi resmi. Katalog akan berubah mengikuti graph Roblox, tetapi tidak mengklaim mencakup semua experience.

## Arsitektur

- `src/` — React UI, state, filter, weighted gacha, dan Motion animations
- `server/roblox.mjs` — Roblox provider, enrichment, normalization, dan cache
- `server/index.mjs` — production Express server
- `vite.config.js` — Vite, React, Tailwind v4, dan API middleware development
- `public/assets/` — aset visual original

## Keamanan

- Tidak meminta Roblox password, cookie, `.ROBLOSECURITY`, atau token privat.
- Link keluar memakai `noopener noreferrer`.
- OAuth belum diaktifkan dan nantinya wajib memakai flow resmi dengan PKCE/backend aman.
- Tidak ada credential Roblox yang disimpan di frontend.

## Next update

Rencana fitur versi berikutnya tersedia di [docs/ROADMAP.md](docs/ROADMAP.md), termasuk:

- Party Gacha untuk mencari game bersama teman atau pasangan.
- Playstyle Persona berbasis preferensi game, dengan hasil bergaya MBTI untuk hiburan dan bukan asesmen psikologis.
