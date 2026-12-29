import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Ledger, booked, seed, current, losers } from '../src/ledger.ts'
import { catalog, operations, readReport } from '../src/tools.ts'

test('chart reconciles with booked sales to the cent and unit', () => {
  for (const key of ['revenue', 'gross', 'units'] as const)
    assert.equal(
      current.reduce((n, d) => n + d[key], 0),
      booked[key],
    )
  assert.equal(booked.revenue, 26791200)
  assert.equal(booked.gross, 10384320)
})
test('a preview is inert, then changes only the approved SKUs and leaves booked sales intact', () => {
  const db = new Ledger()
  const before = db.rows
  const report = readReport(db, 'Director', 'performance')
  const p = db.preview(10)
  assert.deepEqual(db.rows, before)
  assert.deepEqual(
    p.changes.map((c) => c.after),
    [13200, 3520, 5500],
  )
  db.commit('Director', p)
  assert.equal(losers(db.rows).length, 0)
  assert.deepEqual(
    db.rows,
    before.map((row) => ({
      ...row,
      price: row.price < row.cost ? Math.round(row.price * 1.1) : row.price,
    })),
  )
  assert.deepEqual(readReport(db, 'Director', 'performance'), report)
  assert.equal(db.audit[0].impact, 278000)
  assert.throws(() => db.commit('Director', p), /changed/)
})
test('invalid percentages, altered rows, stale quotes and wrong role cannot mutate prices', () => {
  const db = new Ledger()
  for (const pct of ['10', null, 0, 26, NaN, 1.25, -4, Infinity]) assert.throws(() => db.preview(pct))
  const p = db.preview(10)
  assert.throws(() => db.commit('Warehouse', p))
  p.changes[0].after = 10
  assert.throws(() => db.commit('Director', p))
  assert.deepEqual(db.rows, seed)
  const stale = db.preview(10)
  db.commit('Director', db.preview(1))
  assert.throws(() => db.commit('Director', stale), /changed/)
  assert.equal(db.version, 1)
})
test('Warehouse schemas and results contain no financial fields', () => {
  assert.deepEqual(
    catalog('Warehouse').map((t) => t.name),
    ['inventory'],
  )
  assert.doesNotMatch(
    JSON.stringify(readReport(new Ledger(), 'Warehouse', 'inventory')),
    /cost|price|margin|gross|revenue|\$/i,
  )
  for (const key of ['performance', 'margins', 'raise_prices'])
    assert.throws(() => readReport(new Ledger(), 'Warehouse', key))
})
test('the tool requires a one-use permit for the exact call, even when invoked directly', async () => {
  const db = new Ledger()
  const { tools, approval } = operations(db, 'Director', async () => true, new AbortController().signal)
  const call = { id: 'one', name: 'raise_prices', arguments: { percent: 10 } }
  const tool = catalog('Director').find((t) => t.name === call.name)!
  const invoke = (id: string) => tools.callTool(call.name, call.arguments, { callId: id })
  await assert.rejects(invoke('one'))
  assert.equal(await approval.ask({ tool, call, reason: 'rule', fellBack: false }), 'approve')
  await assert.rejects(invoke('other'))
  await assert.rejects(invoke('one'))
  assert.deepEqual(db.rows, seed)
})
