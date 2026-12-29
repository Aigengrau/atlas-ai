import type { ChatRequest, ChatResponse, ProviderSession, ToolCall } from '@tensorpass/aiconnect'
import type { inventory, priceRow } from './ledger.ts'
import type { Operation } from './tools.ts'

export const questions = {
  margins: 'Which products are losing money?',
  pricing: 'Raise prices by 10% on all products below cost.',
  performance: 'What was our gross margin in November?',
  inventory: 'Which products need restocking?',
}
type Item = ReturnType<typeof inventory>
type Line = ReturnType<typeof priceRow>
function render(name: string, content: string, question: string) {
  // The SDK envelopes tool results before sending them to a provider.
  const raw = content.replace(/^<tool-result-[^>]+>\n/, '').replace(/\n<\/tool-result-[^>]+>$/, '')
  if (!raw.startsWith('{'))
    return name === 'raise_prices'
      ? 'The price change was not applied. The catalog is unchanged.'
      : 'I could not read this report. Try another question.'
  const data = JSON.parse(raw)
  if (name === 'raise_prices' && data.applied)
    return (
      'Updated ' +
      data.newPrices.length +
      ' prices. At November volume, gross profit would increase by ' +
      data.projectedGain +
      '. Booked sales are unchanged.'
    )
  if (name === 'inventory') {
    const list: Item[] = /low|restock|reorder|running out/i.test(question) ? data.low : data.products
    return (
      (list.length === data.low.length
        ? 'Two items are below the 25-unit reorder point.'
        : 'There are ' + data.stock + ' units in stock.') +
      '\n\n' +
      list.map((x) => x.name + ' — ' + x.inStock + ' in stock, ' + x.unitsSold + ' sold').join('\n')
    )
  }
  if (name === 'performance')
    return (
      'November gross margin was ' +
      data.margin +
      '. We sold ' +
      data.units.toLocaleString('en-US') +
      ' units for ' +
      data.revenue +
      ' in revenue and ' +
      data.gross +
      ' in gross profit.'
    )
  if (name === 'margins') {
    const list: Line[] = data.belowCost
    if (/list price|price list|all products|all margins|cost of/i.test(question))
      return data.products
        .map((l: Line) => l.name + ' — ' + l.price + ' retail, ' + l.cost + ' cost (' + l.margin + ')')
        .join('\n')
    if (!list.length)
      return 'All eight products now cover their unit costs. The November results still reflect the original prices.'
    return (
      list.length +
      (list.length === 1 ? ' product is' : ' products are') +
      ' priced below cost. At November sales volume, that adds up to a ' +
      data.loss +
      ' gross loss.\n\n' +
      list.map((x) => x.name + ' · ' + x.margin + ' · ' + x.projectedGross).join('\n')
    )
  }
  return 'No matching report. Try asking about stock.'
}
type Choice = { name: Operation; args?: Record<string, unknown> } | { answer: string }
function choose(q: string, director: boolean): Choice {
  if (/\b(raise|increase|change|bump|update|adjust|lift)\b/i.test(q) && /price|pricing|%/i.test(q)) {
    if (!director)
      return {
        answer:
          'Warehouse access is limited to stock and units sold. Price changes require Director access.',
      }
    const match = q.match(/(-?\d+(?:\.\d+)?)\s*(?:%|percent)/i)
    const percent = Number(match?.[1])
    if (
      !Number.isInteger(percent) ||
      percent < 1 ||
      percent > 25 ||
      !/(below cost|loss|losing|negative|unprofitable)/i.test(q)
    )
      return {
        answer:
          'I can preview a 1–25% increase for all products priced below cost. Specify a whole percentage and that group.',
      }
    return { name: 'raise_prices', args: { percent } }
  }
  if (/money|margins?|revenue|profit|loss|cost|pric|sales|gross/i.test(q)) {
    if (!director)
      return {
        answer: 'Warehouse access covers stock and units sold. Ask a director for financial reports.',
      }
    return {
      name: /losing|loss|negative|unprofitable|cost|price|product|margins\b/i.test(q)
        ? 'margins'
        : 'performance',
    }
  }
  if (/stock|inventor|reorder|warehouse|units|sold|products|available/i.test(q))
    return { name: 'inventory' }
  return {
    answer:
      'This scripted demo supports stock' +
      (director ? ', sales, product margins and price increases' : ' and units sold') +
      '. Try a suggested question or connect AI Wallet for free-form analysis.',
  }
}

// Scripted provider for offline review. It sees the same messages as a live
// provider and has NO reference to the ledger. Tool dispatch stays in AI Connect.
export function scripted(delay = 0): ProviderSession {
  let seq = 0
  return {
    providerId: 'atlas-demo',
    model: 'Scripted demo',
    async chat(req: ChatRequest): Promise<ChatResponse> {
      req.signal?.throwIfAborted()
      const q = String(req.messages.findLast((m) => m.role === 'user')?.content ?? '')
      const last = req.messages.at(-1)
      const choice =
        last?.role === 'tool'
          ? { answer: render(last.name, String(last.content), q) }
          : choose(q, !!req.tools?.some((t) => t.name === 'margins'))
      if ('name' in choice && req.tools?.some((t) => t.name === choice.name)) {
        const call: ToolCall = { id: 'demo-' + ++seq, name: choice.name, arguments: choice.args ?? {} }
        return {
          message: { role: 'assistant', content: '', toolCalls: [call] },
          model: this.model,
          finishReason: 'toolCalls',
        }
      }
      const content =
        'answer' in choice ? choice.answer : 'This operation is unavailable in this session.'
      for (const delta of content.match(/\S+\s*/g) ?? []) {
        if (delay) await new Promise((resolve) => setTimeout(resolve, delay))
        req.signal?.throwIfAborted()
        req.onText?.(delta)
      }
      return { message: { role: 'assistant', content }, model: this.model, finishReason: 'stop' }
    },
  }
}
