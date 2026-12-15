# Kuah

Tema showcase All Fill Dev: pesan dan bayar dari meja (kedai mie). Spesifikasi di `docs/PRD.md`, referensi visual di `docs/canvas/`.

**Mode mock:** tanpa database dan API. Semua data ada di `localStorage` browser (`kuah-db-v1`). Tab HP, Dapur, dan Kasir di browser yang sama saling sinkron; setiap tab dianggap satu HP. Pembayaran hanya demo.

```bash
pnpm install
pnpm dev          # http://localhost:3000/?meja=12
pnpm test         # uji pajak, harga, jam, alur ronde
pnpm build
```

- Staf: `/staf/masuk`, PIN demo `123456` (Rina kasir, Dimas dapur, Pemilik).
- Paksa jam (mode demo): `/menu?jam=buka|dapur-tutup|tutup`, kembali normal dengan `?jam=asli`.
- Reset data: tombol "Reset data demo" di `/info` atau Admin; otomatis tiap 04.00 WIB.
- Aturan bisnis ada di `src/lib/mock/api.ts` (fungsi murni). Untuk backend sungguhan, isinya dipindah ke route handler dan store diganti `fetch`.

Env: `NEXT_PUBLIC_SITE_URL` (URL di kartu QR), `NEXT_PUBLIC_DEMO_MODE=true`.
