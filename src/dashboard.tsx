import { useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Search,
  X,
  ArrowUpDown,
  Minus,
} from 'lucide-react'
import {
  booked,
  current,
  prior,
  period,
  number,
  usd,
  pct,
  margin,
  belowCost,
  reorder,
  losers,
} from './ledger.ts'
import type { Product, Role } from './ledger.ts'
import { ItemIcon } from './icons.tsx'

const series = { revenue: 'Revenue', gross: 'Gross profit', units: 'Units sold' }
type Metric = keyof typeof series
const format = (key: Metric, n: number) => (key === 'units' ? number(n) : usd(n))
function Trend({ metric }: { metric: Metric }) {
  const [day, setDay] = useState<number | null>(null)
  const a = current.map((p) => p[metric]),
    b = prior.map((p) => p[metric])
  const unit = metric === 'units' ? 10 : 50000
  const step = Math.ceil(Math.max(...a, ...b) / unit / 4) * unit
  const y = (n: number) => 180 - (180 * n) / (step * 4)
  const path = (points: number[]) =>
    points.map((value, i) => (i ? 'L' : 'M') + i * 30 + ' ' + y(value)).join(' ')
  const top = day === null ? 0 : Math.min(y(a[day]), y(b[day]))
  return (
    <div className="trend">
      <div className="axis">
        {[4, 3, 2, 1, 0].map((n) => (
          <span key={n}>
            {metric === 'units' ? step * n : n ? '$' + (step * n) / 100000 + 'k' : '$0'}
          </span>
        ))}
      </div>
      <div
        className="plot"
        role="slider"
        aria-label={'Daily ' + series[metric] + '. Use arrow keys to inspect values.'}
        tabIndex={0}
        aria-valuemin={1}
        aria-valuemax={30}
        aria-valuenow={(day ?? 29) + 1}
        aria-valuetext={'Nov ' + ((day ?? 29) + 1) + ', ' + format(metric, a[day ?? 29])}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          setDay(Math.min(29, Math.max(0, Math.round((29 * (e.clientX - box.left)) / box.width))))
        }}
        onPointerLeave={() => setDay(null)}
        onBlur={() => setDay(null)}
        onFocus={() => setDay((d) => d ?? 29)}
        onKeyDown={(e) => {
          if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
            e.preventDefault()
            setDay(
              e.key === 'End'
                ? 29
                : e.key === 'Home'
                  ? 0
                  : Math.max(
                      0,
                      Math.min(29, (day ?? 29) + (['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 1)),
                    ),
            )
          }
        }}
      >
        <svg viewBox="0 0 870 180" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="wave" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#416dff" stopOpacity=".21" />
              <stop offset="1" stopColor="#416dff" stopOpacity=".01" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((i) => (
            <line
              key={i}
              x1="0"
              x2="870"
              y1={45 * i}
              y2={45 * i}
              stroke="#dfe5ee"
              strokeDasharray={i === 4 ? '0' : '3 4'}
            />
          ))}
          <path d={path(a) + ' L870 180H0Z'} fill="url(#wave)" />
          <path
            d={path(b)}
            stroke="#a1aec2"
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeWidth="1.8"
            strokeDasharray="5 5"
            strokeLinejoin="round"
          />
          <path
            d={path(a)}
            stroke="var(--blue)"
            strokeLinecap="round"
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </svg>
        <i
          className="point"
          style={{ left: ((day ?? 29) / 29) * 100 + '%', top: y(a[day ?? 29]) / 1.8 + '%' }}
        />
        {day !== null && (
          <>
            <div className="needle" style={{ left: (day / 29) * 100 + '%' }} />
            <div
              className="tip"
              style={{
                left: (day / 29) * 100 + '%',
                top: top / 1.8 + '%',
                transform: 'translate(' + (day > 14 ? '-106%' : '6%') + ', -40%)',
              }}
            >
              <b>
                Nov {day + 1} · {format(metric, a[day])}
              </b>
              <br />
              Prior · {format(metric, b[day])}
            </div>
          </>
        )}
        <div className="days">
          {[1, 5, 10, 15, 20, 25, 30].map((i) => (
            <span key={i} style={{ left: ((i - 1) / 29) * 100 + '%' }}>
              {i === 1 ? 'Nov 1' : i}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
export function Overview({
  role,
  rows,
  changed,
}: {
  role: Role
  rows: readonly Product[]
  changed: string[]
}) {
  const director = role === 'Director'
  const [metric, setMetric] = useState<Metric>(director ? 'revenue' : 'units')
  return (
    <div className="overview">
      <div className="heading">
        <h1>Operations overview</h1>
        <span className="date">
          <span>Sample data</span> <span>·</span>
          <CalendarDays size={15} />
          {period}
        </span>
      </div>
      <section className="panel summary" aria-label="Booked sales">
        <div className="kpis">
          {(Object.keys(series) as Metric[])
            .filter((k) => director || k === 'units')
            .map((k) => {
              const previous = prior.reduce((n, s) => n + s[k], 0)
              return (
                <button key={k} aria-pressed={metric === k} onClick={() => setMetric(k)}>
                  <span>{series[k]}</span>
                  <strong title={format(k, booked[k])}>
                    {k === 'units' ? number(booked[k]) : usd(Math.round(booked[k] / 100) * 100)}
                  </strong>
                  <small>
                    <ArrowUpRight size={14} />
                    {pct((booked[k] - previous) / previous)}
                  </small>
                </button>
              )
            })}
          {!director && (
            <div className="stock-count">
              On hand <strong>{booked.stock} units</strong>
            </div>
          )}
        </div>
        <Trend key={metric} metric={metric} />
        <div className="legend">
          <span>
            <i />
            November
          </span>
          <span>
            <i />
            Previous 30 days
          </span>
        </div>
      </section>
      <Products rows={rows} director={director} changed={changed} />
      <p className="disclaimer">Fictional data · Changes stay in this tab and reset on reload.</p>
    </div>
  )
}
type SortKey = 'name' | 'stock' | 'sold' | 'price' | 'cost' | 'margin'
function Products({
  rows,
  director,
  changed,
}: {
  rows: readonly Product[]
  director: boolean
  changed: string[]
}) {
  const [search, setSearch] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState<{ by: SortKey; asc: boolean } | null>(null)
  const columns: SortKey[] = director
    ? ['name', 'stock', 'cost', 'price', 'margin']
    : ['name', 'sold', 'stock']
  const labels = {
    name: 'Product',
    stock: 'In stock',
    sold: 'Sold',
    price: 'Price',
    cost: 'Unit cost',
    margin: 'Margin',
  }
  const value = (row: Product, by: SortKey) => (by === 'margin' ? margin(row) : row[by])
  const list = rows.filter(
    (p) =>
      (p.name + ' ' + p.sku).toLowerCase().includes(search.trim().toLowerCase()) &&
      (filter === 'all' || (filter === 'loss' ? belowCost(p) : reorder(p))),
  )
  if (sort)
    list.sort((a, b) => {
      const a1 = value(a, sort.by),
        b1 = value(b, sort.by)
      return (a1 === b1 ? 0 : a1 < b1 ? -1 : 1) * (sort.asc ? 1 : -1)
    })
  return (
    <section className="panel products">
      <div className="tabletop">
        <h2>{director ? 'Product pricing' : 'Stock levels'}</h2>
        <div className="filters">
          <button
            aria-label="Search products"
            aria-pressed={showSearch}
            className="icon-button"
            onClick={() => {
              setShowSearch(!showSearch)
              setSearch('')
            }}
          >
            {showSearch ? <X /> : <Search />}
          </button>
          <label className="selectbox">
            <select
              aria-label="Filter products"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">All products</option>
              {director && <option value="loss">Below cost ({losers(rows).length})</option>}
              <option value="low">Low stock ({rows.filter(reorder).length})</option>
            </select>
            <ChevronDown size={14} />
          </label>
        </div>
      </div>
      {showSearch && (
        <input
          className="search"
          aria-label="Product name or SKU"
          placeholder="Find a product or SKU"
          autoFocus
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      )}
      <table>
        <thead>
          <tr>
            {columns.map((k) => (
              <th key={k} aria-sort={sort?.by === k ? (sort.asc ? 'ascending' : 'descending') : 'none'}>
                <button onClick={() => setSort({ by: k, asc: sort?.by !== k || !sort.asc })}>
                  {labels[k]}
                  {sort?.by === k ? sort.asc ? <ArrowUp /> : <ArrowDown /> : <ArrowUpDown />}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.map((p) => (
            <tr key={p.sku} className={changed.includes(p.sku) ? 'changed' : ''}>
              <td>
                <div className="item">
                  <ItemIcon sku={p.sku} />
                  <div>
                    {p.name}
                    <small>{p.sku}</small>
                  </div>
                </div>
              </td>
              {!director && <td>{p.sold}</td>}
              <td>
                {reorder(p) ? (
                  <span className="badge low" title="Below the 25-unit reorder point">
                    {p.stock}
                  </span>
                ) : (
                  p.stock
                )}
              </td>
              {director && (
                <>
                  <td>{usd(p.cost)}</td>
                  <td>{usd(p.price)}</td>
                  <td>
                    <span className={'badge ' + (belowCost(p) ? 'loss' : 'gain')}>
                      {margin(p) === 0 && <Minus size={10} />}
                      {pct(margin(p))}
                    </span>
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!list.length && (
        <div className="empty">
          No matching products.{' '}
          <button
            className="link"
            onClick={() => {
              setSearch('')
              setFilter('all')
            }}
          >
            Show all
          </button>
        </div>
      )}
    </section>
  )
}
