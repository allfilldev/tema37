# PRD Kuah: pesan dan bayar dari meja

14 Desember 2026 · Alan

Dokumen ini untuk developer (manusia atau Claude Code) yang membangun Kuah. Isinya: apa yang dibangun, arsitektur Next.js, cara membaca canvas dan storyboard, model data, alur status, dan kriteria selesai. Detail visual ada di canvas. Detail perilaku ada di dokumen ini.

## 1. Ringkasan

**Kuah** adalah tema Toko Online All Fill Dev untuk kedai mie, rice bowl, dan minuman (mock brand, 1 outlet, 20 meja). Pengunjung memindai kartu QR di meja, langsung masuk ke menu meja itu, memesan per ronde, lalu **membayar setiap ronde dengan QRIS** (atau tunai di kasir). Ronde baru masuk dapur setelah lunas. Staf memakai layar Dapur, Kasir, dan Admin.

- Pengunjung: HP saja. Di desktop, tampilan HP ditaruh di tengah dengan pesan "Buka di HP".
- Staf: tablet atau laptop (desain 1280 × 800).
- Tidak ada landing page, antar, atau ambil.
- Tema ini **pengecualian** dari pola showcase "checkout lewat WhatsApp": Kuah punya backend, database, dan payment gateway.

### Sumber yang harus dibaca

| Sumber | Isi | Lokasi |
| --- | --- | --- |
| PRD ini | Perilaku, arsitektur, data, kriteria selesai | `kuah/PRD-Kuah.md` |
| Keputusan sistem | 9 keputusan sistem pesanan dan QRIS, angka contoh | `kuah/Keputusan-Sistem-Kuah.md` |
| Canvas Kuah | Desain semua layar, data contoh, interaksi mockup | https://claude.ai/artifact/EEtgpWKERsquGMXPp2Rj6v |
| Riset dan keputusan desain | Referensi, palet, font, keputusan awal | `kuah/Riset-Referensi-Kuah.md` |
| Prompt aset | Nama file dan ukuran semua foto | `kuah/Prompt-Generate-Gambar-Kuah.md` |
| Aset jadi | 49 webp hasil proses | `kuah-assets.zip` (produk/, topping/, suasana/, galeri/, cut/) |

### Urutan prioritas kalau ada yang bertentangan

1. PRD ini.
2. `kuah/Keputusan-Sistem-Kuah.md`.
3. Canvas page **kuah** dan **staf** (visual dan teks layar).
4. `kuah/Riset-Referensi-Kuah.md` bagian "Keputusan desain" (palet, font, aturan dapur tutup, meja tidak valid, sesi 6 jam).
5. Canvas page **storyboard** (arah desain dan alur awal). Bagian yang bertentangan dengan sistem (WhatsApp, tagihan perkiraan, patungan, tautan gabung) **sudah tidak berlaku**.
6. Canvas page **awal** dan **arsip**: hanya arsip, jangan dibangun.

## 2. Cara membaca canvas

### 2.1 Struktur

Canvas adalah artifact Design. Isinya file di folder `project/`:

- `project/canvas.json`: indeks. Daftar `boards` (file, posisi, ukuran, `page`, `title`), `pages`, dan `notes` (catatan tempel). Baca ini dulu untuk tahu file mana ada di page mana.
- `project/<Nama>.dc.html`: satu file = satu layar (artboard) atau satu komponen.

Cara mengambil file: dengan tool artifact Claude (`list_files` lalu `read_file` pada slug `6b375315-a69d-4db9-b911-db9bd2f250ef`), atau buka link canvas dan pakai Play untuk mencoba alur. Canvas publik.

### 2.2 Anatomi file `.dc.html`

```html
<x-dc>
  <helmet> ... font dan CSS dasar ... </helmet>
  <div style="width: 390px; height: 844px; ...">   ← layar, style inline = spesifikasi visual
    {{nama}}                                         ← nilai dari renderVals()
    <sc-for list="{{items}}" as="it"> ... </sc-for>  ← perulangan
    <sc-if value="{{kondisi}}"> ... </sc-if>         ← percabangan
    <dc-import name="Dock" active="menu">            ← komponen (file Dock.dc.html)
    <img src="/_blob/<id>">                          ← aset canvas, lihat tabel bagian 12
  </div>
</x-dc>
<script type="text/x-dc" data-dc-script>
class Component extends DCLogic {
  renderVals() { return { ... data contoh dan handler ... }; }
}
</script>
```

Aturan membaca:

- **Style inline adalah spesifikasi.** Ukuran px berlaku untuk lebar HP 390. Terjemahkan ke Tailwind dengan token di bagian 9, jangan menyalin warna hex mentah ke komponen.
- **Data contoh ada di `renderVals()`.** Array menu, ronde, tiket dapur, meja kasir. Pindahkan ke seed database (bagian 7.4), bukan ke komponen.
- **Handler di `renderVals()` hanya simulasi.** Contoh: `pick`, `inc`, `next`. Logika yang benar ada di bagian 5 dan 6 PRD ini.
- **Tinggi 844 = satu layar HP.** Konten di bawah Dock adalah area scroll. `MMenu` setinggi 3.330 px menunjukkan seluruh isi halaman menu yang di-scroll.
- **Atribut `title` pada thumbnail** dan teks "Foto: ..." adalah nama file aset.
- **Catatan tempel (notes)** di canvas berisi aturan perilaku. Isinya sudah dirangkum di PRD ini.
- **Tombol "Simulasikan ... (mode demo)"** hanya tampil saat `DEMO_MODE=true`.

### 2.3 Peta canvas ke route

**Page kuah (pengunjung, 390 × 844)**

| File canvas | Judul | Route / UI | Catatan |
| --- | --- | --- | --- |
| `Dock.dc.html` | Komponen Dock | `components/guest/Dock.tsx` | Nav melayang. Prop `active`, tombol kanan (Pesanan, Bayar ronde, Struk) |
| `MSambut.dc.html` | Sambutan dari QR | Sheet di `/menu` setelah masuk dari QR | Muncul sekali per sesi meja |
| `MMenu.dc.html` | Menu | `/menu` | Tab kategori menempel, Rekomendasi, Penawaran, grid 2 kolom |
| `MDetail.dc.html` | Detail item | `/menu?item=<slug>` (sheet penuh) | Galeri, opsi, harga ikut berubah |
| `MPesanan.dc.html` | Pesanan ronde | `/pesanan` | Keranjang ronde aktif |
| `MBayar.dc.html` | Bayar ronde | Sheet di `/pesanan` lalu `POST /api/ronde` | Ringkasan pajak, pilih QRIS atau tunai |
| `MQris.dc.html` | Bayar QRIS | `/bayar/[rondeId]` (metode QRIS) | QR dinamis, hitung mundur, polling |
| `MBerhasil.dc.html` | Pembayaran berhasil | `/bayar/[rondeId]/berhasil` | Pelacak status |
| `MTunai.dc.html` | Bayar tunai di kasir | `/bayar/[rondeId]` (metode tunai) | Kode pesanan besar |
| `MKedaluwarsa.dc.html` | QR kedaluwarsa | Sheet di `/bayar/[rondeId]` | Buat QR baru atau ubah pesanan |
| `MTagihan.dc.html` | Tagihan | `/tagihan` | Semua ronde meja dari semua HP |
| `MStrukTagihan.dc.html` | Struk pembayaran | `/tagihan/struk` | Struk ronde milik HP ini |
| `MPanggil.dc.html` | Panggil pelayan | `/panggil` | 4 tombol cepat dan Lainnya |
| `MAngkatTangan.dc.html` | Angkat tangan | Layar konfirmasi setelah panggil | Nomor meja besar |
| `MPindahMeja.dc.html` | Pindah meja | Sheet saat scan QR meja lain | |
| `MMejaTidakValid.dc.html` | Meja tidak valid | `/` tanpa sesi atau `?meja` salah | Bisa "Lihat menu saja" |
| `MTutup.dc.html` | Tutup | Ditampilkan di `/menu` saat tutup | Menu tetap bisa dilihat |
| `MDapurTutup.dc.html` | Dapur tutup | Keadaan `/menu` setelah jam dapur | Hanya kategori tertentu bisa dipesan |
| `MInfo.dc.html` | Info kedai | `/info` | Alamat, jam, CTA tema |
| `DDesktop.dc.html` | Desktop | Layout semua route pengunjung di ≥ 768 px | Kolom 430 px di tengah |
| `DCetakMeja.dc.html` | /cetak-meja | `/staf/admin/meja/cetak` | A4, 6 kartu per lembar |

**Page staf (1280 × 800)**

| File canvas | Judul | Route |
| --- | --- | --- |
| `StafBar.dc.html` | Bar atas staf | `components/staff/StaffBar.tsx` |
| `SLogin.dc.html` | Masuk staf | `/staf/masuk` |
| `SDapur.dc.html` | Dapur | `/staf/dapur` |
| `SKasir.dc.html` | Kasir | `/staf/kasir` |
| `SAdmin.dc.html` | Admin · Menu | `/staf/admin/menu` (tab lain di bagian 4.3) |

**Page storyboard**

- `Main.dc.html` (Arah desain): prinsip, palet, font, nada copy. Palet dan font final ada di bagian 9.
- `Alur.dc.html` (Alur HP): A1 sampai A11, B1 sampai B6, C1 sampai C6. Yang masih berlaku: A1 (kartu QR), A3 dan A4 (menu, detail), C2 sampai C6 (meja tidak valid, tutup, dapur tutup, info, desktop dan cetak meja). A7 sampai A10 dan B1 sampai B6 diganti alur bayar dan tagihan sistem.
- Catatan tempel oranye "Tambahan Alan" (angkat tangan, pindah meja) sudah masuk PRD ini.

### 2.4 Logika mockup ke file kode

| Logika di canvas | File di build |
| --- | --- |
| `MDetail` renderVals: harga = dasar + porsi + topping, dikali jumlah | `lib/pricing.ts` (dipakai di client untuk tampilan, dihitung ulang di server) |
| `MBayar` angka service dan PB1 | `lib/tax.ts` |
| `SDapur` urut tiket, menit menunggu, merah ≥ 12 menit | `lib/kitchen.ts` |
| `MBerhasil` langkah status | `lib/order-status.ts` |
| `SKasir` status meja | `lib/tables.ts` |
| `Dock` daftar tab | `components/guest/Dock.tsx` |

## 3. Arsitektur

### 3.1 Stack

- Next.js 15.5 App Router, React 19, TypeScript ~5.9 (bukan 7), Tailwind 4 (token di `@theme` di `globals.css`), pnpm 10.
- Database: **MySQL 8** (sudah ada di aaPanel) dengan **Prisma**. PostgreSQL juga bisa; skema tidak memakai fitur khusus MySQL.
- Pembayaran: interface `PaymentProvider` dengan tiga implementasi: `MidtransProvider` (QRIS Core API), `DemoProvider` (simulasi), dan ruang untuk `XenditProvider`.
- Auth staf: PIN 6 angka (di-hash dengan argon2 atau bcrypt), sesi cookie httpOnly bertanda tangan (`jose`), peran `dapur`, `kasir`, `pemilik`.
- Sesi pengunjung: cookie httpOnly `kuah_sid` (id acak), terikat ke `TableSession` di server.
- Pembaruan status: polling 4 detik (route handler GET + `fetch` di client, berhenti saat tab tidak aktif). SSE boleh ditambah nanti tanpa mengubah data.
- Font Be Vietnam Pro self-host di `src/fonts` (400, 500, 600, 700, 800), `font-variant-numeric: tabular-nums` di seluruh situs.
- Validasi input: `zod` di semua route handler dan server action.
- QR kartu meja: `qrcode` (generate di server sebagai SVG).

### 3.2 Bentuk sistem

```
HP pengunjung (Next.js client)
  │  scan QR /?meja=12
  ▼
Next.js server (App Router)
  ├─ Route handlers  /api/...  (pengunjung, polling, webhook)
  ├─ Server actions  (staf: ubah status, konfirmasi tunai, admin)
  ├─ lib/payments    PaymentProvider ─► Midtrans QRIS (charge, status)
  │                                   ◄─ webhook /api/webhooks/midtrans
  └─ Prisma ─► MySQL (menu, meja, sesi, ronde, pembayaran, panggilan, staf, pengaturan)

Layar staf (Dapur, Kasir, Admin) ── polling 4 dtk ──► Next.js server
```

### 3.3 Struktur folder

```
src/
  app/
    (guest)/
      page.tsx                 # masuk dari QR, validasi meja
      menu/page.tsx
      pesanan/page.tsx
      bayar/[rondeId]/page.tsx
      bayar/[rondeId]/berhasil/page.tsx
      tagihan/page.tsx
      tagihan/struk/page.tsx
      panggil/page.tsx
      info/page.tsx
      layout.tsx               # kolom HP 430 px di desktop, Dock
    staf/
      masuk/page.tsx
      dapur/page.tsx
      kasir/page.tsx
      admin/[tab]/page.tsx
      admin/meja/cetak/page.tsx
      layout.tsx               # StaffBar, cek peran
    api/
      sesi/route.ts
      menu/route.ts
      ronde/route.ts
      ronde/[id]/route.ts
      ronde/[id]/bayar/route.ts
      tagihan/route.ts
      panggil/route.ts
      webhooks/midtrans/route.ts
      demo/bayar/[id]/route.ts
      staf/antrean/route.ts
      staf/kasir/route.ts
  components/guest/  components/staff/  components/ui/
  lib/  pricing.ts tax.ts order-status.ts kitchen.ts tables.ts hours.ts session.ts auth.ts rupiah.ts
  lib/payments/  provider.ts midtrans.ts demo.ts index.ts
  content/site.ts            # kontak All Fill Dev, url, teks tetap
  fonts/
prisma/  schema.prisma  seed.ts
scripts/  reset-demo.ts  expire-rounds.ts
public/images/  produk/ topping/ suasana/ galeri/ cut/  brand/allfilldev-logo.png
```

### 3.4 Variabel lingkungan

| Nama | Contoh | Fungsi |
| --- | --- | --- |
| `DATABASE_URL` | `mysql://kuah:***@127.0.0.1:3306/kuah` | Prisma |
| `SESSION_SECRET` | 32 byte acak | Tanda tangan cookie staf dan pengunjung |
| `PAYMENT_PROVIDER` | `midtrans` atau `demo` | Pilih adapter |
| `MIDTRANS_SERVER_KEY` | | Charge dan verifikasi webhook |
| `MIDTRANS_IS_PRODUCTION` | `false` | Sandbox atau live |
| `DEMO_MODE` | `true` | Tampilkan tombol simulasi, aktifkan reset harian |
| `NEXT_PUBLIC_SITE_URL` | `https://temaN.allfilldev.com` | Link di kartu QR dan metadata |

## 4. Fitur dan perilaku

### 4.1 Masuk dari QR dan sesi meja

1. Kartu QR berisi `https://<site>/?meja=<kode>` (kode = nomor meja, contoh `12`).
2. `/` memanggil `POST /api/sesi` dengan kode meja:
   - Meja tidak ada di tabel `Table` atau nonaktif: tampilkan layar **Meja tidak valid** (`MMejaTidakValid`). Tombol "Lihat menu saja" membuka `/menu?lihat=1` tanpa tombol tambah dan tanpa Dock kanan.
   - Valid: cari `TableSession` aktif untuk meja itu (belum ditutup dan aktivitas terakhir < `sessionHours`, default 6 jam). Kalau tidak ada, buat baru. Simpan id perangkat di cookie `kuah_sid` dan tautkan ke sesi (`SessionDevice`).
   - Redirect ke `/menu`. Sheet **Sambutan** muncul sekali per sesi per perangkat (flag di localStorage `kuah-sambut-<sessionId>`).
3. **Pindah meja** (`MPindahMeja`): perangkat yang sudah punya sesi aktif membuka QR meja lain. Tampilkan sheet:
   - "Pindah, sesi ikut pindah": sesi lama dipindah ke meja baru (`TableSession.tableId` diubah, catat `MoveLog`). Ronde yang belum diantar ikut tampil dengan nomor meja baru di Dapur dan Kasir.
   - "Mulai sesi baru": perangkat dilepas dari sesi lama dan bergabung ke sesi meja baru. Riwayat lama tetap di database.
4. Tanpa QR dan tanpa cookie: tampilkan Meja tidak valid.
5. Staf bisa menutup sesi meja dari Kasir (kosongkan meja). Sesi juga tertutup otomatis setelah `sessionHours` tanpa aktivitas.

### 4.2 Menu dan detail

- Data menu dari database (`GET /api/menu`, cache 30 detik, revalidate saat Admin mengubah menu).
- Tab kategori (Rekomendasi, Mie, Rice bowl, Camilan, Minuman, Dessert) menempel di atas saat scroll dan menyorot kategori yang sedang terlihat.
- Rekomendasi: item dengan `isRecommended`, kartu geser horizontal. Penawaran: satu item paket (`isFeatured`), kartu gelap.
- Pencarian: filter nama dan deskripsi di client.
- Label: Favorit, Pedas, Baru, Vegetarian (warna di bagian 9).
- Item `isAvailable=false` tetap tampil redup dengan teks "Habis hari ini", tanpa tombol tambah.
- Foto: `next/image`, `sizes` sesuai kartu, lazy kecuali 4 kartu pertama.
- **Detail item** (`MDetail`): galeri (packshot cutout di latar ungu muda, lalu foto dekat dan foto di meja kalau ada), nama, deskripsi, label, grup opsi:
  - Level pedas 0 sampai 4 (wajib untuk item yang punya grup ini).
  - Porsi Biasa atau Jumbo (+Rp5.000).
  - Topping tambahan, boleh lebih dari satu, dengan foto kecil.
  - Catatan untuk dapur (maks 120 karakter).
  - Jumlah 1 sampai 20. Tombol "Tambah · RpX" memperbarui harga langsung.
- Minuman memakai grup opsi Es (Normal, Sedikit, Tanpa es) dan Manis (Normal, Kurang).

### 4.3 Pesanan, bayar, dan status

**Keranjang ronde** (`MPesanan`): disimpan di localStorage `kuah-cart-v1-<sessionId>` (belum ke server). Ubah jumlah, ubah opsi (buka detail), hapus. Dock kanan: "Bayar ronde N ›" dengan subtotal.

**Bayar ronde** (`MBayar`):
1. `POST /api/ronde` dengan isi keranjang. Server menghitung ulang harga dari database (jangan percaya harga client), menolak item habis atau di luar jam (pesan jelas, item ditandai di keranjang), lalu membuat `Round` berstatus `MENUNGGU_BAYAR` dengan subtotal, service, PB1, total (bagian 6).
2. Sheet menampilkan ringkasan dan pilihan metode. Tunai hanya tampil kalau `cashEnabled`.
3. Tombol "Bayar RpX pakai QRIS" atau "Bayar RpX di kasir" memanggil `POST /api/ronde/[id]/bayar` dengan metode.

**QRIS** (`MQris`):
- Server memanggil `provider.createQris({ orderId, amount, expiryMinutes: 15 })`, menyimpan `Payment` (status `PENDING`, `qrString`, `expiresAt`).
- Layar menampilkan QR (render dari `qrString` di client), total, hitung mundur dari `expiresAt`, teks "Menunggu pembayaran...".
- Tips bayar dari HP yang sama + tombol "Simpan gambar QR" (unduh PNG dari canvas QR).
- Client polling `GET /api/ronde/[id]` tiap 4 detik. Saat `DIBAYAR`, pindah ke `/bayar/[id]/berhasil`.
- Lewat `expiresAt`: tampilkan sheet **QR kedaluwarsa** (`MKedaluwarsa`). "Buat QR baru" membuat `Payment` baru untuk ronde yang sama. "Ubah pesanan dulu" membatalkan ronde (status `DIBATALKAN`) dan mengembalikan isi ke keranjang.
- Mode demo: tombol "Simulasikan bayar (mode demo)" memanggil `POST /api/demo/bayar/[id]` yang menjalankan jalur yang sama dengan webhook sukses.

**Webhook** (`POST /api/webhooks/midtrans`):
- Verifikasi tanda tangan sesuai dokumentasi Midtrans (SHA512 dari order_id, status_code, gross_amount, dan server key; cek ulang ke dokumen saat implementasi).
- Konfirmasi ulang status lewat API status provider sebelum mengubah data.
- Idempoten: kalau `Payment` sudah `PAID`, balas 200 tanpa perubahan.
- `settlement` atau `capture`: `Payment.status = PAID`, `Round.status = DIBAYAR`, `paidAt` diisi, nomor urut dapur diberikan.
- `expire`, `cancel`, `deny`: `Payment` ditandai sesuai, ronde tetap `MENUNGGU_BAYAR` sampai pengunjung membuat QR baru atau membatalkan.
- Cocokkan `gross_amount` dengan `Round.total`. Tidak cocok: tandai `MISMATCH` dan tampilkan di Kasir, jangan kirim ke dapur.

**Tunai** (`MTunai`):
- `Payment` metode `CASH`, status `PENDING`, kode pesanan `R<meja>-<nomor ronde meja>` (contoh R12-1).
- Muncul di Kasir bagian "Menunggu bayar tunai". Kasir menekan "Terima, kirim ke dapur" (status `PAID`, ronde `DIBAYAR`) atau "Batal".
- HP pengunjung polling dan pindah ke Berhasil saat lunas. Ada link "Ganti ke QRIS".

**Status ronde** (`MBerhasil`, `MTagihan`): Dibayar, Sedang dimasak, Siap, Diantar ke meja. Diperbarui lewat polling.

### 4.4 Tagihan dan struk

- `/tagihan` (`MTagihan`): semua ronde `DIBAYAR` ke atas di sesi meja, dari semua perangkat. Tiap ronde: label "HP ini" atau "dari HP lain", jam bayar, ringkasan item, cara bayar, total, chip status. Kartu ungu: total sudah dibayar dan "Lunas semua" bila tidak ada ronde menunggu bayar.
- Ronde `MENUNGGU_BAYAR` milik HP ini tampil paling atas dengan tombol lanjut bayar.
- `/tagihan/struk` (`MStrukTagihan`): struk ronde milik perangkat ini, nomor struk `KUH-<id pendek>`, rincian per ronde dengan pajak, total dibayar. "Simpan struk" mengunduh PNG atau membuka cetak.
- Tidak ada patungan dan tidak ada tautan gabung (sudah diganti sesi meja bersama).

### 4.5 Panggil pelayan

- `/panggil` (`MPanggil`): Minta air putih, Alat makan, Tisu, Minta tagihan, dan Lainnya (teks maks 80 karakter).
- `POST /api/panggil` membuat `WaiterCall`. Batas: 1 panggilan per perangkat per 30 detik (balas pesan "Tunggu sebentar").
- Setelah terkirim: layar **Angkat tangan** (`MAngkatTangan`) dengan nomor meja besar dan isi permintaan, teks "Terkirim ke kasir · jam".
- Muncul di Kasir (daftar dan badge "Panggil" di kartu meja). Kasir menekan "Selesai".

### 4.6 Jam buka, dapur tutup, tutup

- Pengaturan per hari (Senin sampai Minggu): buka, tutup, jam dapur terakhir, atau libur. Default dari kontak All Fill Dev: Senin sampai Sabtu 07.00 sampai 22.00, dapur sampai 21.30, Minggu tutup. Semua waktu WIB (`Asia/Jakarta`) dihitung di server.
- Setelah jam dapur: hanya kategori dengan `availableAfterKitchen=true` (default Minuman dan Dessert) yang bisa dipesan. Banner di menu (`MDapurTutup`). Item lain redup dengan teks "Dapur tutup".
- Di luar jam buka: layar **Tutup** (`MTutup`) dengan jam buka berikutnya. "Lihat menu dulu" membuka menu tanpa tombol tambah.
- Server menolak `POST /api/ronde` di luar aturan ini.

### 4.7 Layar staf

**Masuk** (`SLogin`): pilih nama staf, ketik PIN 6 angka. Salah 5 kali: kunci 5 menit. Peran menentukan tab yang terlihat (dapur: Dapur; kasir: Dapur dan Kasir; pemilik: semua).

**Dapur** (`SDapur`): tiga kolom.
- Baru dibayar (`DIBAYAR`), Dimasak (`DIMASAK`), Siap diantar (`SIAP`). Urut dari `paidAt` paling lama.
- Kartu: nomor meja, nomor ronde atau "dari HP lain" (berdasarkan perangkat), menit sejak dibayar (merah ≥ 12 menit), item dengan jumlah dan opsi, cara bayar.
- Tombol "Mulai masak", "Siap", "Sudah diantar" memajukan status (server action, cek peran).
- Polling 4 detik, bunyi notifikasi saat ada tiket baru (bisa dimatikan).
- Hanya ronde lunas yang pernah tampil di dapur.

**Kasir** (`SKasir`):
- Peta 20 meja: kosong, aktif (jumlah ronde, total dibayar), tunggu tunai, badge Panggil.
- Panel kanan: Menunggu bayar tunai (kode, meja, isi, umur, Terima atau Batal), Panggilan pelayan (Selesai), ringkasan hari ini (masuk, jumlah ronde, QRIS, tunai).
- Klik meja: detail sesi (ronde, status, tombol Tutup meja).

**Admin** (`SAdmin`, hanya pemilik). Tab:

| Tab | Isi | Ada di mockup |
| --- | --- | --- |
| Menu | Daftar, cari, tambah, ubah, foto, harga, label, Tersedia, Setelah dapur tutup | Ya |
| Kategori dan opsi | Urutan kategori, grup opsi (pedas, porsi, topping, es, manis) dan harga tambahan | Tidak, ikuti pola tabel Menu |
| Meja dan kartu QR | Daftar meja, aktif/nonaktif, cetak kartu (`/staf/admin/meja/cetak`) | Cetak ya (`DCetakMeja`) |
| Jam buka | Per hari, jam dapur | Tidak |
| Pajak dan service | Service %, PB1 %, nyala/mati, urutan hitung | Tidak |
| Pembayaran | QRIS nyala, Tunai nyala/mati, mode sandbox atau live (baca saja dari env) | Tidak |
| Staf | Nama, peran, reset PIN | Tidak |
| Laporan | Ringkasan harian: total, per metode, per item terlaris, ekspor CSV | Tidak |

Tab tanpa mockup memakai komponen yang sama dengan tab Menu: kartu putih, tabel, toggle, tombol ungu.

### 4.8 Desktop dan cetak meja

- Route pengunjung di ≥ 768 px: latar `#F2F2F6`, kolom 430 px di tengah berisi tampilan HP, kolom kiri berisi logo, "Buka di HP untuk pengalaman terbaik.", dan foto `desktop-suasana` (`DDesktop`). Dock tetap di bawah kolom.
- `/staf/admin/meja/cetak` (`DCetakMeja`): A4, 6 kartu per lembar, kartu berisi logo, "Meja N", QR ke `NEXT_PUBLIC_SITE_URL/?meja=N`, "Duduk, pindai, pesan.". `@page { size: A4; margin: 0 }`. Saat `DEMO_MODE=true`, alias publik `/cetak-meja` (noindex) boleh dibuka tanpa login supaya pembeli tema bisa mencoba.

### 4.9 Mode demo

- `PAYMENT_PROVIDER=demo` dan `DEMO_MODE=true` di showcase.
- Tombol simulasi di QRIS dan Tunai. Banner kecil "Mode demo, tidak ada uang sungguhan" di layar bayar.
- Login staf demo memakai PIN yang ditampilkan di halaman masuk (contoh 123456).
- `scripts/reset-demo.ts` dijalankan tiap hari 04.00 WIB (cron pm2 atau crontab): hapus sesi, ronde, pembayaran, panggilan; kembalikan seed; buat ulang beberapa tiket contoh di Dapur dan Kasir supaya layar staf tidak kosong.

### 4.10 ShowcaseCTA dan kontak

- Tombol "Pesan tema ini · All Fill Dev" hanya di Sambutan dan Info kedai (tidak mengganggu alur pesan). Tidak memakai ShowcaseCTA melayang di layar pengunjung karena bentrok dengan Dock. Di layar staf tidak ada CTA.
- `content/site.ts` memakai kontak All Fill Dev (WhatsApp `62895326422692`, tampilan `+62 895-3264-22692`, email `info@allfilldev.com`, alamat `Pd. Bukit Agung No.1 Blok H, Sumurboto, Banyumanik, Semarang`, maps `https://maps.app.goo.gl/rhZBkKp7CNydwZQh7`, Instagram `@allfilldev`).
- Logo All Fill Dev sebagai mask satu warna: `--color-logo: #8B2FE0` di latar terang, `--color-logo-light: #C4A1F2` di latar gelap.

## 5. Status dan transisi

```
Round:   MENUNGGU_BAYAR ──bayar lunas──► DIBAYAR ──Mulai masak──► DIMASAK ──Siap──► SIAP ──Sudah diantar──► DIANTAR
              │
              ├─ pengunjung "Ubah pesanan dulu" ─► DIBATALKAN
              └─ kasir "Batal" (tunai) ─────────► DIBATALKAN

Payment: PENDING ─► PAID | EXPIRED | FAILED | CANCELLED | MISMATCH
```

- Satu ronde boleh punya beberapa `Payment` (QR baru setelah kedaluwarsa, ganti metode), maksimal satu `PAID`.
- Status pengunjung: DIBAYAR = "Dibayar", DIMASAK = "Sedang dimasak", SIAP = "Siap", DIANTAR = "Diantar ke meja".
- Transisi staf hanya maju satu langkah. Pemilik boleh mengembalikan satu langkah (salah tekan).

## 6. Harga dan pajak

```ts
// lib/pricing.ts
unitPrice = item.price + sum(selectedOptions.priceDelta)
lineTotal = unitPrice * qty
subtotal  = sum(lineTotal)

// lib/tax.ts  (bilangan bulat rupiah, Math.round)
if (taxOrder === 'SERVICE_THEN_PB1') {
  service = serviceOn ? round(subtotal * servicePct / 100) : 0
  pb1     = pb1On     ? round((subtotal + service) * pb1Pct / 100) : 0
} else { // 'BOTH_ON_SUBTOTAL'
  service = serviceOn ? round(subtotal * servicePct / 100) : 0
  pb1     = pb1On     ? round(subtotal * pb1Pct / 100) : 0
}
total = subtotal + service + pb1
```

Uji wajib (default service 5%, PB1 10%, urutan service dulu):

| Subtotal | Service | PB1 | Total |
| --- | --- | --- | --- |
| 95.000 | 4.750 | 9.975 | 109.725 |
| 38.000 | 1.900 | 3.990 | 43.890 |
| 42.000 | 2.100 | 4.410 | 48.510 |

Contoh detail: Mie Kuah Tom Yum Rp30.000 + Jumbo Rp5.000 + Telur rebus Rp4.000 = Rp39.000.

Format rupiah tanpa spasi: `Rp109.725` (`Intl.NumberFormat('id-ID')`). Tidak ada biaya tambahan untuk QRIS di sisi pengunjung.

## 7. Data

### 7.1 Skema (Prisma, ringkas)

```prisma
model Category   { id Int @id @default(autoincrement()) slug String @unique name String sort Int availableAfterKitchen Boolean @default(false) items MenuItem[] }
model MenuItem   { id Int @id @default(autoincrement()) slug String @unique name String description String price Int categoryId Int category Category @relation(fields:[categoryId], references:[id])
                   labels String  // "FAVORIT,PEDAS"
                   image String imageCut String? gallery String? // json array
                   isAvailable Boolean @default(true) isRecommended Boolean @default(false) isFeatured Boolean @default(false) sort Int
                   optionGroups MenuItemOptionGroup[] }
model OptionGroup { id Int @id @default(autoincrement()) key String @unique name String required Boolean multi Boolean options Option[] }
model Option      { id Int @id @default(autoincrement()) groupId Int group OptionGroup @relation(fields:[groupId], references:[id]) name String priceDelta Int @default(0) image String? sort Int isDefault Boolean @default(false) }
model MenuItemOptionGroup { itemId Int groupId Int @@id([itemId, groupId]) }  // + relasi

model Table        { id Int @id @default(autoincrement()) code String @unique label String active Boolean @default(true) sessions TableSession[] }
model TableSession { id String @id @default(cuid()) tableId Int openedAt DateTime @default(now()) lastActivityAt DateTime closedAt DateTime? devices SessionDevice[] rounds Round[] calls WaiterCall[] }
model SessionDevice{ id String @id  // = cookie kuah_sid
                     sessionId String joinedAt DateTime @default(now()) }

model Round { id String @id @default(cuid()) sessionId String deviceId String tableNo Int numberInTable Int  // ronde ke-N di meja
              status RoundStatus subtotal Int service Int pb1 Int total Int
              createdAt DateTime @default(now()) paidAt DateTime? cookingAt DateTime? readyAt DateTime? servedAt DateTime?
              items RoundItem[] payments Payment[] }
model RoundItem { id Int @id @default(autoincrement()) roundId String itemId Int nameSnapshot String unitPrice Int qty Int options Json note String? }
model Payment { id String @id @default(cuid()) roundId String method PayMethod status PayStatus amount Int provider String providerRef String? qrString String? cashCode String? expiresAt DateTime? paidAt DateTime? raw Json? createdAt DateTime @default(now()) }
model WaiterCall { id String @id @default(cuid()) sessionId String deviceId String type String note String? createdAt DateTime @default(now()) doneAt DateTime? }
model Staff   { id Int @id @default(autoincrement()) name String role StaffRole pinHash String active Boolean @default(true) }
model Setting { id Int @id @default(1) servicePct Int pb1Pct Int serviceOn Boolean pb1On Boolean taxOrder TaxOrder cashEnabled Boolean sessionHours Int hours Json qrisExpiryMinutes Int }

enum RoundStatus { MENUNGGU_BAYAR DIBAYAR DIMASAK SIAP DIANTAR DIBATALKAN }
enum PayMethod   { QRIS CASH }
enum PayStatus   { PENDING PAID EXPIRED FAILED CANCELLED MISMATCH }
enum StaffRole   { DAPUR KASIR PEMILIK }
enum TaxOrder    { SERVICE_THEN_PB1 BOTH_ON_SUBTOTAL }
```

Nama, harga, dan opsi disimpan sebagai snapshot di `RoundItem` supaya struk lama tidak berubah saat menu diubah.

### 7.2 Penyimpanan di perangkat

| Kunci | Tempat | Isi |
| --- | --- | --- |
| `kuah_sid` | Cookie httpOnly, 12 jam | Id perangkat |
| `kuah_staff` | Cookie httpOnly, 12 jam | Sesi staf (id, peran) |
| `kuah-cart-v1-<sessionId>` | localStorage | Keranjang ronde aktif |
| `kuah-sambut-<sessionId>` | localStorage | Sambutan sudah dilihat |
| `kuah-call-at` | localStorage | Jam panggilan terakhir (bantu batas 30 detik, server tetap memeriksa) |

### 7.3 API pengunjung

| Method dan path | Fungsi |
| --- | --- |
| `POST /api/sesi` `{ meja }` | Validasi meja, buat atau gabung sesi, set cookie. Balas `{ status: 'ok' \| 'invalid' \| 'move', ... }` |
| `POST /api/sesi/pindah` `{ meja, mode: 'pindah' \| 'baru' }` | Pindah meja |
| `GET /api/menu` | Kategori, item, opsi, status jam (buka, dapur tutup, tutup) |
| `POST /api/ronde` `{ items: [{ itemId, qty, optionIds, note }] }` | Buat ronde `MENUNGGU_BAYAR`, balas rincian dan total |
| `POST /api/ronde/[id]/bayar` `{ method }` | Buat pembayaran, balas `qrString` dan `expiresAt` atau `cashCode` |
| `DELETE /api/ronde/[id]` | Batalkan ronde yang belum dibayar |
| `GET /api/ronde/[id]` | Status ronde dan pembayaran (polling) |
| `GET /api/tagihan` | Semua ronde sesi meja |
| `POST /api/panggil` `{ type, note? }` | Panggil pelayan |
| `POST /api/webhooks/midtrans` | Notifikasi pembayaran |
| `POST /api/demo/bayar/[id]` | Hanya saat `DEMO_MODE=true` |

Semua route pengunjung memeriksa cookie `kuah_sid` dan hanya memberi data sesi milik perangkat itu.

### 7.4 Seed (dari canvas)

**Kategori:** Mie, Rice bowl, Camilan, Minuman (setelah dapur tutup), Dessert (setelah dapur tutup). Paket Berdua di kategori Mie dengan `isFeatured`.

**Menu (21 + paket):**

| Slug | Nama | Kategori | Harga | Label | Deskripsi singkat |
| --- | --- | --- | --- | --- | --- |
| mie-ayam-jamur | Mie Kuah Ayam Jamur | Mie | 28.000 | Favorit | Kaldu ayam bening, jamur kecap, sawi |
| mie-tomyum | Mie Kuah Tom Yum | Mie | 30.000 | Pedas, Baru | Kuah asam pedas, udang, telur |
| mie-bakso | Mie Kuah Bakso Sapi | Mie | 30.000 | | Bakso sapi, kaldu sapi, daun bawang |
| mie-pangsit | Mie Kuah Pangsit | Mie | 30.000 | | Pangsit rebus, kaldu ayam, sawi |
| mie-yamin | Mie Yamin Ayam | Mie | 27.000 | Favorit | Mie kering manis gurih, ayam kecap |
| mie-goreng-udang | Mie Goreng Udang | Mie | 32.000 | | Udang, telur, sawi (seed: habis) |
| rb-cakalang | Rice Bowl Cakalang | Rice bowl | 32.000 | Pedas | Cakalang suwir dengan sambal matah |
| rb-ayam-matah | Rice Bowl Ayam Sambal Matah | Rice bowl | 30.000 | Favorit | Ayam goreng renyah, sambal matah |
| rb-sapi-lada | Rice Bowl Sapi Lada Hitam | Rice bowl | 35.000 | Baru | Irisan sapi saus lada hitam |
| rb-tahu-lada | Rice Bowl Tahu Lada | Rice bowl | 26.000 | Vegetarian | Tahu goreng saus lada hitam |
| pangsit-goreng | Pangsit Goreng | Camilan | 18.000 | Favorit | 6 pangsit renyah, saus sambal |
| lumpia-udang | Lumpia Udang | Camilan | 20.000 | | 4 lumpia udang dan sayur |
| tahu-cabai-garam | Tahu Cabai Garam | Camilan | 18.000 | Pedas | Tahu goreng, bawang putih, cabai |
| bakwan-jagung | Bakwan Jagung | Camilan | 15.000 | Vegetarian | 4 bakwan jagung renyah |
| es-teh-jeruk | Es Teh Jeruk | Minuman | 12.000 | | Teh, irisan jeruk, es |
| es-kopi-susu | Es Kopi Susu | Minuman | 20.000 | Baru | Gula aren dan susu segar |
| es-jeruk-peras | Es Jeruk Peras | Minuman | 14.000 | | Jeruk peras segar |
| teh-tarik | Teh Tarik | Minuman | 16.000 | | Teh susu hangat berbusa |
| es-cokelat | Es Cokelat | Minuman | 18.000 | | Cokelat susu dingin |
| puding-gula-aren | Puding Gula Aren | Dessert | 15.000 | Baru | Puding santan, sirup gula aren |
| es-teler | Es Teler | Dessert | 20.000 | Favorit | Alpukat, kelapa muda, nangka |
| paket-berdua | Paket Berdua | Mie | 75.000 | | 2 Mie Kuah Ayam Jamur + 2 Es Teh Jeruk (normal Rp80.000) |

Rekomendasi: mie-ayam-jamur, rb-cakalang, es-kopi-susu.

**Grup opsi:**

| Grup | Wajib | Pilihan | Dipakai di |
| --- | --- | --- | --- |
| Level pedas | Ya, satu | 0, 1, 2 (default), 3, 4 | Semua mie dan rice bowl, tahu cabai garam |
| Porsi | Ya, satu | Biasa (default), Jumbo +5.000 | Semua mie dan rice bowl |
| Topping | Tidak, banyak | Telur rebus +4.000, Telur ceplok +5.000, Bakso ikan +6.000, Pangsit kuah +5.000, Ayam kecap +7.000, Jamur +4.000, Sawi +3.000, Kerupuk +3.000 | Mie kuah: telur rebus, bakso ikan, pangsit kuah, sawi. Mie kering dan rice bowl: telur ceplok, ayam kecap, jamur, kerupuk |
| Es | Ya, satu | Normal (default), Sedikit, Tanpa es | Minuman dingin |
| Manis | Ya, satu | Normal (default), Kurang | Semua minuman |

Harga topping selain telur rebus, bakso ikan, pangsit kuah, dan sawi adalah contoh dan bisa diubah di Admin.

**Lainnya:** meja 1 sampai 20; staf Rina (kasir), Dimas (dapur), Pemilik; pengaturan service 5%, PB1 10%, urutan service dulu, tunai nyala, sesi 6 jam, QRIS 15 menit, jam seperti bagian 4.6.

## 8. Layout dan responsif

| Lebar | Pengunjung | Staf |
| --- | --- | --- |
| < 768 | Layar HP penuh, Dock melayang 12 px dari tepi | Tidak didukung, tampilkan "Buka di tablet atau laptop" |
| 768 sampai 1023 | Kolom HP 430 px di tengah | Dapur 2 kolom (Siap diantar di bawah), Kasir panel kanan pindah ke bawah peta meja |
| ≥ 1024 | Kolom 430 px dan kolom kiri berisi pesan dan foto | Sesuai mockup 1280 |

- Sheet (Sambutan, Bayar ronde, QR kedaluwarsa, Pindah meja) muncul dari bawah, latar belakang meredup `rgba(20,18,28,.72)` (di mockup digambar sebagai #4A4752), tutup dengan geser ke bawah, tombol, atau Esc.
- Detail item: halaman sheet penuh, foto di atas, konten di kartu putih radius 28.
- Target sentuh minimal 44 px. Aksi utama di sepertiga bawah layar.
- Struk untuk pelayan dan layar angkat tangan menjaga layar tetap menyala dengan Screen Wake Lock jika browser mendukung.

## 9. Token desain (`@theme` di globals.css)

| Token | Hex | Pakai untuk |
| --- | --- | --- |
| `--color-accent` | #8B2FE0 | Tombol utama, bar, chip aktif, ikon tambah (teks putih 5,86:1) |
| `--color-accent-ink` | #6A1DB5 | Teks ungu kecil, link (7,33:1 di atas tint) |
| `--color-accent-tint` | #F3EAFD | Latar ungu muda (Sambutan, QRIS, Detail, chip Favorit) |
| `--color-accent-dark` | #C4A1F2 | Ungu di area gelap: nav aktif, logo, chip (8,59:1 di atas ink) |
| `--color-ink` | #14121C | Teks utama, Dock, panel gelap, layar Tutup |
| `--color-ink-2` | #23212C | Kotak di area gelap |
| `--color-ink-3` | #2E2A3A | Item nav aktif di Dock |
| `--color-body` | #3A3746 | Teks sekunder |
| `--color-muted` | #5E5B6A | Teks kecil, meta (6,6:1 di putih) |
| `--color-on-dark` | #B8B5C4 | Teks sekunder di area gelap |
| `--color-surface` | #F2F2F6 | Kartu menu, latar foto produk, latar staf |
| `--color-surface-2` | #F7F7FA | Kartu pesanan |
| `--color-line` | #E3E2EA | Border |
| `--color-line-soft` | #EFEEF3 | Pemisah baris |
| `--color-field` | #CFCFD8 | Border input, radio kosong |
| `--color-open` | #1E9E57 | Titik "Buka" |
| `--color-ok-bg` / `--color-ok` | #E7F5EC / #1E7A45 | Label Vegetarian, status Diantar |
| `--color-warn-bg` / `--color-warn` / `--color-warn-line` | #FFF4D6 / #7A4D00 / #B7791F | Status Siap, meja tunggu tunai |
| `--color-hot-bg` / `--color-hot` | #FDECEC / #B42318 | Label Pedas, item belum dipilih, tunggu ≥ 12 menit |
| `--color-logo` / `--color-logo-light` | #8B2FE0 / #C4A1F2 | Logo |

- Font: Be Vietnam Pro, semua angka `tabular-nums`. Judul layar 34/800 letter-spacing -0,02em; judul sheet 24 sampai 26/800; nama item 14 sampai 16/700; harga 14 sampai 15/800; teks 13 sampai 15/400; label 11 sampai 12/700 atau 800.
- Radius: kartu menu 20, sheet 28, tombol 14 sampai 16, Dock 22, chip dan pill 99.
- Tidak ada box-shadow. Tidak ada latar krem atau beige. Label tidak hanya dibedakan warna (selalu ada teks).

## 10. Motion

Tanpa library animasi. CSS transition dengan `motion-safe:`; semua mati di `prefers-reduced-motion`.

| No | Gerak | Durasi |
| --- | --- | --- |
| M1 | Sheet naik dari bawah, latar meredup | 240 ms masuk, 180 ms keluar |
| M2 | Tombol + di kartu memantul kecil, angka di Dock bertambah | 180 ms |
| M3 | Harga di tombol Tambah berganti (fade angka) | 120 ms |
| M4 | Tab kategori: garis bawah bergeser ke tab aktif | 180 ms |
| M5 | Titik "Menunggu pembayaran" berdenyut | 1,2 s berulang |
| M6 | Ceklis Berhasil muncul membesar, langkah status terisi | 320 ms |
| M7 | Kartu Dapur pindah kolom: fade dan geser | 200 ms |
| M8 | Toast "Ronde N masuk dapur" | 3 detik tampil |

## 11. Aksesibilitas, keamanan, SEO

- Sheet: `role="dialog"`, `aria-modal`, fokus masuk dan kembali. Pilihan opsi: radio dan checkbox asli. Stepper: `aria-label` dan `aria-live`.
- Status pembayaran dan dapur diumumkan dengan `aria-live="polite"`.
- Harga, ketersediaan, jam, dan total selalu dihitung ulang di server.
- Webhook: verifikasi tanda tangan, konfirmasi ulang status, idempoten, cek nominal.
- Route `/staf/*` dan server action staf memeriksa cookie dan peran di middleware dan di setiap action.
- Rate limit: panggil pelayan 30 detik per perangkat, login staf 5 kali per 5 menit, buat ronde 10 per menit per perangkat.
- Semua route pengunjung dan staf `noindex`. Hanya metadata dasar untuk `/` (judul "Kuah · Duduk, pindai, pesan.").

## 12. Peta aset

Semua file ada di `kuah-assets.zip`. Taruh di `public/images/<folder>/`. Kolom blob adalah id `/_blob/<id>` di canvas.

| File | Blob di canvas | Dipakai di |
| --- | --- | --- |
| produk/mie-ayam-jamur.webp | e40593c477c4077014122c6fbbbe72ee | Menu, Admin |
| produk/mie-tomyum.webp | b15957d62f5dbfdd3474d790fb647aed | Menu, Pesanan, Dapur tutup, Admin |
| produk/mie-bakso.webp | 1b7299655a78e332c6665c9fc8c69b57 | Menu, Admin |
| produk/mie-pangsit.webp | 545fb55651c91c7b6c889291818a6d99 | Menu |
| produk/mie-yamin.webp | e1db349ea6839e0ffea80ff381d8419d | Menu |
| produk/mie-goreng-udang.webp | 239fcfee9b842bc761692eccb64d9e15 | Menu, Admin |
| produk/rb-cakalang.webp | 525066584e300966cc6dc75d09bc9c92 | Menu, Pesanan, Dapur tutup, Admin |
| produk/rb-ayam-matah.webp | e4b33976cba73480bd3959c9d508a2eb | Menu |
| produk/rb-sapi-lada.webp | 2c79ff430d96387ac1090c038d52d291 | Menu |
| produk/rb-tahu-lada.webp | e3c875874f059fc9ca83dad1c7e9f7b0 | Menu, Admin |
| produk/pangsit-goreng.webp | bc300c1646a1f31ae450e84d35d8563b | Menu, Admin |
| produk/lumpia-udang.webp | a8afbbde9b5b53f1ee4f81490c0cbecb | Menu |
| produk/tahu-cabai-garam.webp | 29c49b9a89d3ce94fbf1af0280a1bb61 | Menu |
| produk/bakwan-jagung.webp | 1c669a49a64a62c64de1755ef15a9d19 | Menu |
| produk/es-teh-jeruk.webp | 570c152d86e1161c9461aa77a71d9d6a | Menu, Pesanan, Dapur tutup, Admin |
| produk/es-kopi-susu.webp | e13ff03b5eda5926efbf3ea5778de172 | Menu, Dapur tutup, Admin |
| produk/es-jeruk-peras.webp | e20951a792d2404ad3614e44c7120707 | Menu |
| produk/teh-tarik.webp | 9934fd3a1a106f49d702ca70ee9102bb | Menu |
| produk/es-cokelat.webp | 3f12846d23a602193206e658e01c90fd | Menu |
| produk/puding-gula-aren.webp | 9eb239c86efab1b5591fad8c6a63acd2 | Menu, Admin |
| produk/es-teler.webp | 1030b9b1ff38633f518c2b991aac4873 | Menu |
| produk/paket-berdua.webp | 4c5f5d2d9b24c2d9200dd9de07e75301 | Detail paket |
| cut/paket-berdua-cut.webp | df5c95b5a9b56241697f9556bb1c40ec | Kartu Penawaran |
| cut/mie-tomyum-cut.webp | 1bba63dff3ceef105614e040a367e66e | Detail (slide 1, thumbnail) |
| cut/mie-ayam-jamur-cut.webp | 1da7d03808f6f4e76baf666a319c97ca | Detail (slide 1) |
| cut/rb-cakalang-cut.webp | f681ac6c137810bc48161183b34d443b | Detail (slide 1) |
| cut/es-kopi-susu-cut.webp | 446171bc0d1d23230a981a60eecf8876 | Detail (slide 1) |
| cut/es-teh-jeruk-cut.webp | ba684288ff24576f9e745fc21fcd6970 | Cadangan |
| galeri/mie-tomyum-dekat.webp | e0a338285ed0119b79981a1c8f2e32df | Detail slide 2 |
| galeri/mie-tomyum-meja.webp | 17d55f32da575c12e256781654220c3f | Detail slide 3 |
| galeri/mie-ayam-jamur-dekat.webp | 3c1a6c28f1c3d260057462198c04bb7a | Detail slide 2 |
| galeri/mie-ayam-jamur-meja.webp | b48caec346dade574ff9ed13507e47f8 | Detail slide 3 |
| galeri/rb-cakalang-dekat.webp | aca5a24aed8b386dfbd8e9ab96d18fea | Detail slide 2 |
| galeri/rb-cakalang-meja.webp | e03aa120b2534e4feb61d1bb398087f8 | Detail slide 3 |
| galeri/es-kopi-susu-dekat.webp | b02ba5b3552252459101966355c5a147 | Detail slide 2 |
| galeri/es-kopi-susu-meja.webp | f8322b4124b3d2f5e9bf20489c35087e | Detail slide 3 |
| topping/telur-rebus.webp | acf57ede2d23926c4fe24c8a42b96dea | Detail topping |
| topping/telur-ceplok.webp | 922b0c5e08c8ab5ea885012a5e3f93a5 | Detail topping |
| topping/bakso-ikan.webp | 8c0344bea9959574dcf0283b9d1ac0d1 | Detail topping |
| topping/pangsit-kuah.webp | 86042b1979914642d79afa2eff107946 | Detail topping |
| topping/ayam-kecap.webp | 42693ca544552a14a53ca510815da441 | Detail topping |
| topping/jamur.webp | 549fa8951913427785f87f3544a96c63 | Detail topping |
| topping/sawi.webp | 726c37ef05894cd9f4e9948a32c8a4dc | Detail topping |
| topping/kerupuk.webp | 7c9c785c185d1b093562c8e25655eb9b | Detail topping |
| suasana/sambut-meja.webp | 5b80b97110a93ff2199e812bc3a672ed | Sambutan (390 × 330, cover) |
| suasana/info-kedai.webp | 49f35d43debb2786f142319bef8ff0d8 | Info kedai |
| suasana/tutup-kedai.webp | 7be6d9b949c2b9a969f31507435387f7 | Tutup |
| suasana/meja-qr.webp | e654cf5717a0518003df71e8d490dd26 | Meja tidak valid |
| suasana/desktop-suasana.webp | 2879b147d5da312e532b4008c778de71 | Desktop |
| (logo) brand/allfilldev-logo.png | ce0c04460f671a8209a74c5a5ca859ec | Logo mask di semua layar |

Ukuran: produk dan paket 800 × 800, cutout 800 × 800 transparan, topping 240 × 240, galeri dan suasana 1280 × 720 (sambut-meja 1170 × 990). QR di `MQris` dan `DCetakMeja` adalah contoh; di build QR dibuat dari data.

## 13. Deploy

Ikuti tahap 7 alur showcase (aaPanel, pm2, nginx proxy, SSL). Tambahan untuk Kuah:

1. Buat database dan user MySQL di aaPanel, isi `.env.production`.
2. `pnpm install --frozen-lockfile && pnpm prisma migrate deploy && pnpm prisma db seed && pnpm build`.
3. Webhook Midtrans diarahkan ke `https://<domain>/api/webhooks/midtrans` (hanya kalau memakai sandbox atau live).
4. Cron reset demo: `pm2 start scripts/reset-demo.ts --name kuah-reset --cron "0 4 * * *" --no-autorestart` (lewat `tsx`), atau crontab server.
5. Cron kedaluwarsa (opsional, tiap menit): tandai `Payment` lewat `expiresAt` sebagai `EXPIRED`. Pemeriksaan juga dilakukan saat polling, jadi cron ini hanya merapikan data.
6. Jangan restart atau `pm2 update` app lain.

## 14. Kriteria selesai

1. Scan `/?meja=12` membuat atau bergabung ke sesi Meja 12. `/?meja=99` menampilkan Meja tidak valid.
2. Dua perangkat dengan `?meja=12` melihat Tagihan yang sama.
3. Harga di Detail berubah sesuai opsi; server menghasilkan angka yang sama.
4. Tiga uji pajak di bagian 6 lolos sebagai unit test.
5. Ronde baru masuk Dapur hanya setelah pembayaran `PAID` (QRIS lewat webhook atau demo, tunai lewat Kasir).
6. Webhook ganda tidak membuat perubahan ganda. Nominal berbeda ditandai `MISMATCH` dan tidak masuk dapur.
7. QR lewat 15 menit menampilkan QR kedaluwarsa; QR baru bisa dibuat untuk ronde yang sama.
8. Status di HP berubah dalam 5 detik setelah dapur menekan tombol.
9. Setelah jam dapur, hanya Minuman dan Dessert bisa dipesan; di luar jam buka semua ditolak server.
10. Item yang dimatikan di Admin tampil "Habis hari ini" di HP dalam 30 detik.
11. Panggil pelayan muncul di Kasir dengan nomor meja; panggilan kedua dalam 30 detik ditolak.
12. Pindah meja memindahkan sesi; Dapur menampilkan nomor meja baru.
13. Route staf tidak bisa dibuka tanpa login dan peran yang sesuai.
14. Cetak meja menghasilkan A4 dengan 6 QR yang bisa dipindai ke URL yang benar.
15. Mode demo: alur penuh bisa dicoba tanpa uang sungguhan, dan reset harian mengembalikan data contoh.
16. `pnpm build` lolos, Lighthouse aksesibilitas ≥ 90 di `/menu`, tidak ada error console.

## 15. Pertanyaan terbuka

1. Nomor tema dan port (`temaN`, `30NN`).
2. MySQL atau PostgreSQL di server.
3. Akun Midtrans (sandbox untuk showcase, live hanya untuk klien) dan apakah Xendit perlu disiapkan sejak awal.
4. Jadwal reset demo (usul 04.00 WIB) dan PIN demo yang ditampilkan.
5. Isi tab Admin tanpa mockup (Kategori dan opsi, Jam, Pajak, Pembayaran, Staf, Laporan): cukup mengikuti pola tabel Menu, atau perlu mockup dulu.
6. Bunyi notifikasi di Dapur dan Kasir: nyala default atau tidak.
7. Harga contoh topping selain empat yang ada di mockup.
