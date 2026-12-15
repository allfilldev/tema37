import { computeTotals } from '../tax'
import type { Category, KuahDB, Label, MenuItem, OptionGroup, Round, RoundItem, Setting, Staff, Table } from '../types'

export const DB_VERSION = 1
export const DEMO_PIN = '123456'

const P = (f: string) => `/images/produk/${f}.webp`
const C = (f: string) => `/images/cut/${f}-cut.webp`
const G = (f: string, v: 'dekat' | 'meja') => `/images/galeri/${f}-${v}.webp`
const T = (f: string) => `/images/topping/${f}.webp`

export const CATEGORIES: Category[] = [
  { id: 1, slug: 'mie', name: 'Mie', sort: 1, availableAfterKitchen: false },
  { id: 2, slug: 'rice-bowl', name: 'Rice bowl', sort: 2, availableAfterKitchen: false },
  { id: 3, slug: 'camilan', name: 'Camilan', sort: 3, availableAfterKitchen: false },
  { id: 4, slug: 'minuman', name: 'Minuman', sort: 4, availableAfterKitchen: true },
  { id: 5, slug: 'dessert', name: 'Dessert', sort: 5, availableAfterKitchen: true },
]

/** Id opsi tetap supaya relasi item ke subset topping mudah dibaca. */
export const OPT = {
  pedas: [101, 102, 103, 104, 105],
  biasa: 201,
  jumbo: 202,
  telurRebus: 301,
  telurCeplok: 302,
  baksoIkan: 303,
  pangsitKuah: 304,
  ayamKecap: 305,
  jamur: 306,
  sawi: 307,
  kerupuk: 308,
  esNormal: 401,
  esSedikit: 402,
  tanpaEs: 403,
  manisNormal: 501,
  manisKurang: 502,
} as const

export const OPTION_GROUPS: OptionGroup[] = [
  {
    id: 1,
    key: 'pedas',
    name: 'Level pedas',
    required: true,
    multi: false,
    options: ['Tidak', '', 'Sedang', '', 'Pedas'].map((hint, i) => ({
      id: OPT.pedas[i],
      groupId: 1,
      name: String(i),
      hint: hint || undefined,
      priceDelta: 0,
      sort: i,
      isDefault: i === 2,
    })),
  },
  {
    id: 2,
    key: 'porsi',
    name: 'Porsi',
    required: true,
    multi: false,
    options: [
      { id: OPT.biasa, groupId: 2, name: 'Biasa', priceDelta: 0, sort: 0, isDefault: true },
      { id: OPT.jumbo, groupId: 2, name: 'Jumbo', priceDelta: 5000, sort: 1, isDefault: false },
    ],
  },
  {
    id: 3,
    key: 'topping',
    name: 'Topping tambahan',
    required: false,
    multi: true,
    options: (
      [
        [OPT.telurRebus, 'Telur rebus', 4000, 'telur-rebus'],
        [OPT.telurCeplok, 'Telur ceplok', 5000, 'telur-ceplok'],
        [OPT.baksoIkan, 'Bakso ikan', 6000, 'bakso-ikan'],
        [OPT.pangsitKuah, 'Pangsit kuah', 5000, 'pangsit-kuah'],
        [OPT.ayamKecap, 'Ayam kecap', 7000, 'ayam-kecap'],
        [OPT.jamur, 'Jamur', 4000, 'jamur'],
        [OPT.sawi, 'Sawi', 3000, 'sawi'],
        [OPT.kerupuk, 'Kerupuk', 3000, 'kerupuk'],
      ] as const
    ).map(([id, name, priceDelta, img], i) => ({ id, groupId: 3, name, priceDelta, image: T(img), sort: i, isDefault: false })),
  },
  {
    id: 4,
    key: 'es',
    name: 'Es',
    required: true,
    multi: false,
    options: [
      { id: OPT.esNormal, groupId: 4, name: 'Normal', priceDelta: 0, sort: 0, isDefault: true },
      { id: OPT.esSedikit, groupId: 4, name: 'Sedikit', priceDelta: 0, sort: 1, isDefault: false },
      { id: OPT.tanpaEs, groupId: 4, name: 'Tanpa es', priceDelta: 0, sort: 2, isDefault: false },
    ],
  },
  {
    id: 5,
    key: 'manis',
    name: 'Manis',
    required: true,
    multi: false,
    options: [
      { id: OPT.manisNormal, groupId: 5, name: 'Normal', priceDelta: 0, sort: 0, isDefault: true },
      { id: OPT.manisKurang, groupId: 5, name: 'Kurang', priceDelta: 0, sort: 1, isDefault: false },
    ],
  },
]

const MIE_KUAH = [{ groupId: 1 }, { groupId: 2 }, { groupId: 3, optionIds: [OPT.telurRebus, OPT.baksoIkan, OPT.pangsitKuah, OPT.sawi] }]
const KERING = [{ groupId: 1 }, { groupId: 2 }, { groupId: 3, optionIds: [OPT.telurCeplok, OPT.ayamKecap, OPT.jamur, OPT.kerupuk] }]
const DINGIN = [{ groupId: 4 }, { groupId: 5 }]

type Row = [slug: string, name: string, cat: number, price: number, labels: Label[], desc: string, groups: MenuItem['optionGroups']]

const ROWS: Row[] = [
  ['mie-ayam-jamur', 'Mie Kuah Ayam Jamur', 1, 28000, ['FAVORIT'], 'Kaldu ayam bening, jamur kecap, sawi. Hangat dan ringan.', MIE_KUAH],
  ['mie-tomyum', 'Mie Kuah Tom Yum', 1, 30000, ['PEDAS', 'BARU'], 'Kuah asam pedas, udang, telur. Seger buat malam yang dingin.', MIE_KUAH],
  ['mie-bakso', 'Mie Kuah Bakso Sapi', 1, 30000, [], 'Bakso sapi, kaldu sapi, daun bawang.', MIE_KUAH],
  ['mie-pangsit', 'Mie Kuah Pangsit', 1, 30000, [], 'Pangsit rebus, kaldu ayam, sawi.', MIE_KUAH],
  ['mie-yamin', 'Mie Yamin Ayam', 1, 27000, ['FAVORIT'], 'Mie kering manis gurih, ayam kecap.', KERING],
  ['mie-goreng-udang', 'Mie Goreng Udang', 1, 32000, [], 'Udang, telur, sawi.', KERING],
  ['rb-cakalang', 'Rice Bowl Cakalang', 2, 32000, ['PEDAS'], 'Cakalang suwir dengan sambal matah.', KERING],
  ['rb-ayam-matah', 'Rice Bowl Ayam Sambal Matah', 2, 30000, ['FAVORIT'], 'Ayam goreng renyah, sambal matah.', KERING],
  ['rb-sapi-lada', 'Rice Bowl Sapi Lada Hitam', 2, 35000, ['BARU'], 'Irisan sapi saus lada hitam.', KERING],
  ['rb-tahu-lada', 'Rice Bowl Tahu Lada', 2, 26000, ['VEGETARIAN'], 'Tahu goreng saus lada hitam.', KERING],
  ['pangsit-goreng', 'Pangsit Goreng', 3, 18000, ['FAVORIT'], '6 pangsit renyah, saus sambal.', []],
  ['lumpia-udang', 'Lumpia Udang', 3, 20000, [], '4 lumpia udang dan sayur.', []],
  ['tahu-cabai-garam', 'Tahu Cabai Garam', 3, 18000, ['PEDAS'], 'Tahu goreng, bawang putih, cabai.', [{ groupId: 1 }]],
  ['bakwan-jagung', 'Bakwan Jagung', 3, 15000, ['VEGETARIAN'], '4 bakwan jagung renyah.', []],
  ['es-teh-jeruk', 'Es Teh Jeruk', 4, 12000, [], 'Teh, irisan jeruk, es.', DINGIN],
  ['es-kopi-susu', 'Es Kopi Susu', 4, 20000, ['BARU'], 'Gula aren dan susu segar.', DINGIN],
  ['es-jeruk-peras', 'Es Jeruk Peras', 4, 14000, [], 'Jeruk peras segar.', DINGIN],
  ['teh-tarik', 'Teh Tarik', 4, 16000, [], 'Teh susu hangat berbusa.', [{ groupId: 5 }]],
  ['es-cokelat', 'Es Cokelat', 4, 18000, [], 'Cokelat susu dingin.', DINGIN],
  ['puding-gula-aren', 'Puding Gula Aren', 5, 15000, ['BARU'], 'Puding santan, sirup gula aren.', []],
  ['es-teler', 'Es Teler', 5, 20000, ['FAVORIT'], 'Alpukat, kelapa muda, nangka.', []],
  ['paket-berdua', 'Paket Berdua', 1, 75000, [], '2 Mie Kuah Ayam Jamur + 2 Es Teh Jeruk.', []],
]

const WITH_GALLERY = ['mie-ayam-jamur', 'mie-tomyum', 'rb-cakalang', 'es-kopi-susu']
const RECOMMENDED = ['mie-ayam-jamur', 'rb-cakalang', 'es-kopi-susu']

export function seedItems(): MenuItem[] {
  return ROWS.map(([slug, name, categoryId, price, labels, description, optionGroups], i) => {
    const g = WITH_GALLERY.includes(slug)
    return {
      id: i + 1,
      slug,
      name,
      description,
      price,
      compareAtPrice: slug === 'paket-berdua' ? 80000 : undefined,
      categoryId,
      labels,
      image: P(slug),
      imageCut: g || slug === 'paket-berdua' ? C(slug) : undefined,
      gallery: g ? [C(slug), G(slug, 'dekat'), G(slug, 'meja')] : slug === 'paket-berdua' ? [C(slug), P(slug)] : [],
      isAvailable: slug !== 'mie-goreng-udang',
      isRecommended: RECOMMENDED.includes(slug),
      isFeatured: slug === 'paket-berdua',
      sort: i,
      optionGroups,
    }
  })
}

const OPEN = { open: '07:00', close: '22:00', kitchenClose: '21:30' }

export const DEFAULT_SETTING: Setting = {
  servicePct: 5,
  pb1Pct: 10,
  serviceOn: true,
  pb1On: true,
  taxOrder: 'SERVICE_THEN_PB1',
  cashEnabled: true,
  sessionHours: 6,
  hours: [null, OPEN, OPEN, OPEN, OPEN, OPEN, OPEN],
  qrisExpiryMinutes: 15,
}

export const STAFF: Staff[] = [
  { id: 1, name: 'Rina', role: 'KASIR', pin: DEMO_PIN, active: true },
  { id: 2, name: 'Dimas', role: 'DAPUR', pin: DEMO_PIN, active: true },
  { id: 3, name: 'Pemilik', role: 'PEMILIK', pin: DEMO_PIN, active: true },
]

export function seedTables(): Table[] {
  return Array.from({ length: 20 }, (_, i) => ({ id: i + 1, code: String(i + 1), label: `Meja ${i + 1}`, active: true }))
}

/** Database awal plus beberapa tiket contoh supaya layar Dapur dan Kasir tidak kosong. */
export function createSeed(now: number): KuahDB {
  const items = seedItems()
  const db: KuahDB = {
    version: DB_VERSION,
    seededAt: now,
    categories: CATEGORIES.map((c) => ({ ...c })),
    items,
    optionGroups: structuredClone(OPTION_GROUPS),
    tables: seedTables(),
    sessions: [],
    devices: [],
    rounds: [],
    payments: [],
    calls: [],
    staff: STAFF.map((s) => ({ ...s })),
    setting: structuredClone(DEFAULT_SETTING),
    moves: [],
    kitchenSeq: 0,
    roundLog: {},
  }
  addSampleTickets(db, now)
  return db
}

const MIN = 60_000

function line(db: KuahDB, slug: string, qty: number, optionIds: number[] = [], note?: string): RoundItem {
  const item = db.items.find((i) => i.slug === slug)!
  const opts = optionIds.map((id) => {
    const g = db.optionGroups.find((x) => x.options.some((o) => o.id === id))!
    const o = g.options.find((x) => x.id === id)!
    return { groupKey: g.key, groupName: g.name, optionId: o.id, name: o.name, priceDelta: o.priceDelta }
  })
  return {
    itemId: item.id,
    nameSnapshot: item.name,
    image: item.image,
    unitPrice: item.price + opts.reduce((a, o) => a + o.priceDelta, 0),
    qty,
    options: opts,
    note,
  }
}

function addSampleTickets(db: KuahDB, now: number) {
  const samples: { table: number; status: Round['status']; paidAgo: number; method: 'QRIS' | 'CASH'; items: RoundItem[] }[] = [
    {
      table: 7,
      status: 'DIBAYAR',
      paidAgo: 14,
      method: 'QRIS',
      items: [line(db, 'mie-bakso', 2, [OPT.pedas[1], OPT.biasa]), line(db, 'es-jeruk-peras', 2, [OPT.esNormal, OPT.manisNormal])],
    },
    {
      table: 3,
      status: 'DIBAYAR',
      paidAgo: 4,
      method: 'CASH',
      items: [line(db, 'rb-ayam-matah', 1, [OPT.pedas[3], OPT.jumbo]), line(db, 'pangsit-goreng', 1)],
    },
    {
      table: 9,
      status: 'DIMASAK',
      paidAgo: 9,
      method: 'QRIS',
      items: [line(db, 'mie-ayam-jamur', 1, [OPT.pedas[0], OPT.biasa, OPT.telurRebus], 'tanpa daun bawang'), line(db, 'teh-tarik', 1, [OPT.manisKurang])],
    },
    {
      table: 15,
      status: 'SIAP',
      paidAgo: 16,
      method: 'QRIS',
      items: [line(db, 'rb-sapi-lada', 1, [OPT.pedas[2], OPT.biasa]), line(db, 'es-kopi-susu', 1, [OPT.esSedikit, OPT.manisNormal])],
    },
  ]
  for (const s of samples) {
    const sessionId = `seed-s${s.table}`
    const deviceId = `seed-d${s.table}`
    db.sessions.push({ id: sessionId, tableId: s.table, openedAt: now - (s.paidAgo + 6) * MIN, lastActivityAt: now - s.paidAgo * MIN })
    db.devices.push({ id: deviceId, sessionId, joinedAt: now - (s.paidAgo + 6) * MIN })
    const subtotal = s.items.reduce((a, i) => a + i.unitPrice * i.qty, 0)
    const totals = computeTotals(subtotal, db.setting)
    const paidAt = now - s.paidAgo * MIN
    const roundId = `seed-r${s.table}`
    db.kitchenSeq += 1
    db.rounds.push({
      id: roundId,
      sessionId,
      deviceId,
      tableNo: s.table,
      numberInTable: 1,
      status: s.status,
      ...totals,
      createdAt: paidAt - 2 * MIN,
      paidAt,
      cookingAt: s.status !== 'DIBAYAR' ? paidAt + 2 * MIN : undefined,
      readyAt: s.status === 'SIAP' ? paidAt + 12 * MIN : undefined,
      kitchenNo: db.kitchenSeq,
      items: s.items,
    })
    db.payments.push({
      id: `seed-p${s.table}`,
      roundId,
      method: s.method,
      status: 'PAID',
      amount: totals.total,
      provider: s.method === 'QRIS' ? 'demo' : 'kasir',
      cashCode: s.method === 'CASH' ? `R${s.table}-1` : undefined,
      paidAt,
      createdAt: paidAt - MIN,
    })
  }

  // Meja 5: menunggu bayar tunai.
  {
    const sessionId = 'seed-s5'
    const deviceId = 'seed-d5'
    db.sessions.push({ id: sessionId, tableId: 5, openedAt: now - 8 * MIN, lastActivityAt: now - 3 * MIN })
    db.devices.push({ id: deviceId, sessionId, joinedAt: now - 8 * MIN })
    const items = [line(db, 'mie-yamin', 2, [OPT.pedas[2], OPT.biasa, OPT.kerupuk]), line(db, 'es-teh-jeruk', 2, [OPT.esNormal, OPT.manisNormal])]
    const totals = computeTotals(
      items.reduce((a, i) => a + i.unitPrice * i.qty, 0),
      db.setting,
    )
    db.rounds.push({ id: 'seed-r5', sessionId, deviceId, tableNo: 5, numberInTable: 1, status: 'MENUNGGU_BAYAR', ...totals, createdAt: now - 3 * MIN, items })
    db.payments.push({ id: 'seed-p5', roundId: 'seed-r5', method: 'CASH', status: 'PENDING', amount: totals.total, provider: 'kasir', cashCode: 'R5-1', createdAt: now - 3 * MIN })
  }

  // Panggilan dari meja 9.
  db.calls.push({ id: 'seed-c9', sessionId: 'seed-s9', deviceId: 'seed-d9', tableNo: 9, type: 'Minta air putih', createdAt: now - 1 * MIN })
}
