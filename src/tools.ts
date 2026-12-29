import type { ConversationApproval, ToolDefinition, ToolSource } from '@tensorpass/aiconnect'
import { booked, inventory, losers, pct, priceRow, reorder, total, usd } from './ledger.ts'
import type { Ledger, Proposal, Role } from './ledger.ts'

export const names = {
  inventory: 'Stock levels',
  performance: 'November sales',
  margins: 'Product margins',
  raise_prices: 'Review price increase',
}
export type Operation = keyof typeof names
export type Review = (proposal: Proposal, signal: AbortSignal) => Promise<boolean>
const empty = { type: 'object', properties: {}, additionalProperties: false }
const read = (name: Operation, description: string): ToolDefinition => ({
  name,
  title: names[name],
  description,
  annotations: { readOnlyHint: true },
  inputSchema: empty,
})
export function catalog(role: Role): ToolDefinition[] {
  const common = [
    read(
      'inventory',
      'Available product quantities, units sold in November, and restock requests. No arguments.',
    ),
  ]
  if (role === 'Warehouse') return common
  return [
    ...common,
    read(
      'performance',
      'Realized November revenue, gross profit and gross margin. Never affected by changes to the price list. No arguments.',
    ),
    read(
      'margins',
      'Compare list prices with costs. Shows projected gross at November volumes and all items currently selling below cost. No arguments.',
    ),
    {
      name: 'raise_prices',
      title: names.raise_prices,
      description:
        'Propose a percentage increase for ALL products currently priced below cost. Only on explicit request. Requires human approval before applying. Never repeat a request.',
      inputSchema: {
        type: 'object',
        properties: { percent: { type: 'integer', minimum: 1, maximum: 25 } },
        required: ['percent'],
        additionalProperties: false,
      },
    },
  ]
}

export function readReport(db: Ledger, role: Role, name: string) {
  const rows = db.rows
  if (name === 'inventory')
    return {
      stock: booked.stock,
      reorderBelow: 25,
      low: rows.filter(reorder).map(inventory),
      products: rows.map(inventory),
    }
  if (role !== 'Director') throw Error('Access denied.')
  if (name === 'performance')
    return {
      month: 'November 2026',
      revenue: usd(booked.revenue),
      gross: usd(booked.gross),
      margin: pct(booked.margin),
      units: booked.units,
    }
  if (name === 'margins') {
    const loss = losers(rows)
    return {
      basis: 'current prices at November volume',
      loss: usd(total(loss, (p) => (p.cost - p.price) * p.sold)),
      belowCost: loss.map(priceRow),
      products: rows.map(priceRow),
    }
  }
  throw Error('Unknown operation.')
}

// The permit lives for one call in one turn. Even if a provider emits
// multiple write calls, at most one can reach the approval UI.
export function operations(
  db: Ledger,
  role: Role,
  review: Review,
  signal: AbortSignal,
  readonly = false,
) {
  const offered = catalog(role).filter((t) => !readonly || t.name !== 'raise_prices')
  let approved: { id: string; proposal: Proposal } | undefined
  let asked = false
  const approval: ConversationApproval = {
    policy: { mode: 'ask', rules: [{ tool: 'raise_prices', effect: 'ask' }], timeoutMs: 120000 },
    async ask({ call, signal: deadline }) {
      if (
        readonly ||
        role !== 'Director' ||
        asked ||
        signal.aborted ||
        call.name !== 'raise_prices' ||
        Object.keys(call.arguments).length !== 1
      )
        return 'decline'
      asked = true
      const preview = db.preview(call.arguments.percent)
      const active = deadline ? AbortSignal.any([deadline, signal]) : signal
      if (!(await review(structuredClone(preview), active)) || active.aborted) return 'decline'
      approved = { id: call.id, proposal: preview }
      return 'approve'
    },
  }
  const tools: ToolSource = {
    async listTools() {
      return offered
    },
    async callTool(name, args, options) {
      signal.throwIfAborted()
      options?.signal?.throwIfAborted()
      if (!offered.some((t) => t.name === name))
        throw Error('This operation is unavailable for this role.')
      if (name !== 'raise_prices') {
        if (Object.keys(args).length) throw Error('This report accepts no arguments.')
        return JSON.stringify(readReport(db, role, name))
      }
      const permit = approved
      approved = undefined
      if (
        !permit ||
        permit.id !== options?.callId ||
        permit.proposal.percent !== args.percent ||
        Object.keys(args).length !== 1
      )
        throw Error('No matching approval.')
      const { changes, impact } = db.commit(role, permit.proposal)
      return JSON.stringify({
        applied: true,
        newPrices: changes.map((c) => ({ name: c.name, price: usd(c.after) })),
        projectedGain: usd(impact),
      })
    },
  }
  return { tools, approval }
}
