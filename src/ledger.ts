// Prices and costs are INTEGER US cents throughout. A new list price must
// never rewrite revenue on a sale already booked in November.
export type Role = 'Director' | 'Warehouse'
export type Product = {
  sku: string
  name: string
  price: number
  cost: number
  stock: number
  sold: number
}
export const seed: readonly Product[] = [
  { sku: 'PK-24', name: 'Summit Pack', price: 12000, cost: 12960, stock: 56, sold: 110 },
  { sku: 'JK-02', name: 'Alpine Shell', price: 18000, cost: 10100, stock: 18, sold: 490 },
  { sku: 'BT-08', name: 'Ridge Boots', price: 14500, cost: 7370, stock: 124, sold: 384 },
  { sku: 'TN-03', name: 'Horizon Tent', price: 26000, cost: 16500, stock: 42, sold: 196 },
  { sku: 'FL-12', name: 'Trail Flask', price: 3200, cost: 3328, stock: 203, sold: 250 },
  { sku: 'LP-05', name: 'Base Lantern', price: 5000, cost: 5100, stock: 14, sold: 132 },
  { sku: 'BG-01', name: 'Valley Duffel', price: 9400, cost: 5550, stock: 75, sold: 308 },
  { sku: 'CP-04', name: 'Trek Cap', price: 3400, cost: 1570, stock: 181, sold: 480 },
]
export const usd = (cents: number) =>
  (cents < 0 ? '-' : '') +
  '$' +
  (Math.abs(cents) / 100).toLocaleString('en-US', {
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  })
export const pct = (ratio: number) => (ratio * 100).toFixed(1) + '%'
export const number = (n: number) => n.toLocaleString('en-US')
export const margin = (p: Product) => (p.price - p.cost) / p.price
export const belowCost = (p: Product) => p.price < p.cost
export const reorder = (p: Product) => p.stock < 25
export const total = (rows: readonly Product[], fn: (p: Product) => number) =>
  rows.reduce((sum, p) => sum + fn(p), 0)
export function summary(rows: readonly Product[]) {
  const revenue = total(rows, (p) => p.price * p.sold)
  const gross = total(rows, (p) => (p.price - p.cost) * p.sold)
  return {
    revenue,
    gross,
    units: total(rows, (p) => p.sold),
    stock: total(rows, (p) => p.stock),
    margin: gross / revenue,
  }
}
export const booked = summary(seed)
export const period = 'Nov 1 – 30, 2026'

// Allocate the fixture's exact monthly units to days. Last month's baseline
// is a separate synthetic series. Chart and summary use the same records.
function distribute(weights: number[], volumes: number[]) {
  const sum = weights.reduce((s, n) => s + n, 0)
  let consumed = 0
  return weights.map((w) => {
    const previous = consumed
    consumed += w
    return summary(
      seed.map((p, i) => ({
        ...p,
        sold: Math.round((volumes[i] * consumed) / sum) - Math.round((volumes[i] * previous) / sum),
      })),
    )
  })
}
export const current = distribute(
  [
    4, 7, 6, 8, 7, 10, 9, 8, 6, 7, 10, 13, 11, 12, 9, 8, 11, 10, 13, 14, 12, 10, 12, 16, 14, 15, 13, 16,
    19, 17,
  ],
  seed.map((p) => p.sold),
)
export const prior = distribute(
  [5, 4, 6, 5, 6, 8, 7, 5, 6, 8, 7, 8, 7, 9, 10, 8, 7, 8, 10, 9, 8, 11, 9, 8, 9, 11, 10, 11, 10, 12],
  [121, 414, 318, 169, 270, 150, 263, 452],
)
export const inventory = (p: Product) => ({
  sku: p.sku,
  name: p.name,
  inStock: p.stock,
  unitsSold: p.sold,
})
export function priceRow(p: Product) {
  return {
    sku: p.sku,
    name: p.name,
    price: usd(p.price),
    cost: usd(p.cost),
    margin: pct(margin(p)),
    unitsSold: p.sold,
    projectedGross: usd((p.price - p.cost) * p.sold),
  }
}
export function losers(rows: readonly Product[]) {
  return rows.filter(belowCost).sort((a, b) => margin(a) - margin(b))
}
export type Change = { sku: string; name: string; before: number; after: number; units: number }
export type Proposal = { percent: number; changes: Change[]; impact: number; version: number }
export type Audit = Proposal & { at: string }
export function proposal(rows: readonly Product[], percent: unknown, version: number): Proposal {
  if (typeof percent !== 'number' || !Number.isInteger(percent) || percent < 1 || percent > 25)
    throw Error('Choose a whole percent from 1 to 25.')
  const changes = losers(rows).map((p) => ({
    sku: p.sku,
    name: p.name,
    before: p.price,
    after: Math.round((p.price * (100 + percent)) / 100),
    units: p.sold,
  }))
  if (!changes.length) throw Error('No products are currently priced below cost.')
  return {
    percent,
    changes,
    version,
    impact: changes.reduce((n, c) => n + (c.after - c.before) * c.units, 0),
  }
}

// One tab owns a sandbox ledger. The role switch is for demonstration.
// An actual deployment would keep all rows and permission checks server-side.
export class Ledger {
  #rows = structuredClone([...seed])
  #revision = 0
  #audit: Audit[] = []
  get rows(): readonly Product[] {
    return structuredClone(this.#rows)
  }
  get version() {
    return this.#revision
  }
  get audit(): readonly Audit[] {
    return structuredClone(this.#audit)
  }
  preview(percent: unknown) {
    return proposal(this.#rows, percent, this.version)
  }
  commit(role: Role, approved: Proposal) {
    if (role !== 'Director') throw Error('Director access required.')
    if (this.version !== approved.version) throw Error('Prices changed. Request a fresh preview.')
    const exact = this.preview(approved.percent)
    if (JSON.stringify(exact) !== JSON.stringify(approved))
      throw Error('Price preview changed. Request a fresh preview.')
    const prices = new Map(exact.changes.map((c) => [c.sku, c.after]))
    this.#rows = this.#rows.map((p) => ({ ...p, price: prices.get(p.sku) ?? p.price }))
    this.#revision++
    this.#audit.unshift({ ...exact, at: new Date().toISOString() })
    return exact
  }
}
