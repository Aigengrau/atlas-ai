// Run against the production bundle after building. No AI account or extension.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'

const external = process.env.ATLAS_URL
const server = external
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 4878, strictPort: true } })
const url = external || 'http://127.0.0.1:4878/'
const browser = await chromium.launch({ headless: true })
const errors = []
const output = 'output/playwright/'
await mkdir(output, { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(12000)
  page.on('pageerror', (error) => errors.push(error.message))
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  const click = async (name) => button(name).click()
  const title = async (text) => page.locator('.feed').getByText(text, { exact: false }).first().waitFor()
  const shot = async (name) => {
    await page.waitForTimeout(220)
    await page.screenshot({ path: output + name + '.png', fullPage: true })
  }
  const role = async (name) => page.getByLabel('Switch role').selectOption(name)
  const width = async (width, height) => {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(150)
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Overflow at ' + width,
    )
  }
  const price = () => page.locator('.products tbody tr').first().locator('td').nth(3).innerText()
  const askPrice = 'Preview a 10% price increase'
  const ready = () => page.locator('.send:not(.stop)').waitFor()
  await page.goto(url)
  await title('$1,508 gross loss')
  await page.evaluate(() => document.fonts.ready)
  await shot('overview')
  for (const [w, h] of [
    [320, 690],
    [390, 844],
    [768, 1024],
    [800, 750],
    [1024, 768],
    [1280, 720],
    [1440, 900],
  ]) {
    await width(w, h)
    const box = await button(askPrice).boundingBox()
    assert.ok(box && box.y + box.height < h, 'Action below fold ' + w)
    if (w === 390 || w === 1280) await shot('overview-' + w)
  }
  await page.locator('.trace').first().click()
  await page.locator('.inline-trace').getByText('margins({})').waitFor()
  await shot('trace')
  await page.locator('.trace').first().click()
  await click(askPrice)
  await button('Decline').waitFor()
  assert.equal(await price(), '$120')
  await shot('review')
  await click('Decline')
  await ready()
  await title('not applied')
  assert.equal(await price(), '$120')
  await page
    .getByLabel('Ask Atlas', { exact: true })
    .filter({ visible: true })
    .first()
    .fill('Increase prices by 10% for all products below cost')
  await click('Send question')
  await click('Approve changes')
  await ready()
  await title('Updated 3 prices')
  assert.equal(await price(), '$132')
  await click('Check margins again')
  await ready()
  await title('All eight products')
  await page.getByRole('navigation').getByText('Price history').click()
  await page.getByText('10% increase approved').waitFor()
  await shot('history')
  await click('Overview')
  await click('Search products')
  await page.getByLabel('Product name or SKU').fill('ZZZZ')
  await page.getByText('No matching products.', { exact: false }).waitFor()
  await click('Show all')
  await page.getByLabel('Filter products').selectOption('low')
  assert.equal(await page.locator('.products tbody tr').count(), 2)
  await page.getByRole('button', { name: /Units sold/ }).click()
  await page.getByRole('slider').focus()
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.getByRole('slider').getAttribute('aria-valuenow'), '29')
  await role('Warehouse')
  await title('Two items')
  assert.equal(await page.locator('.overview').count(), 1)
  assert.equal(await page.locator('body').getByText('Gross profit', { exact: true }).count(), 0)
  assert.doesNotMatch(await page.locator('body').innerText(), /\$|Summit Pack ·|Price history/)
  await click('What was our gross margin?')
  await ready()
  await title('Warehouse access')
  await shot('warehouse')
  await role('Director')
  await title('All eight products')
  await click('Reset demo')
  await click('Reset prices and chat')
  await title('$1,508 gross loss')
  assert.equal(await price(), '$120')
  await click(askPrice)
  await button('Approve changes').waitFor()
  await role('Warehouse')
  await role('Director')
  await title('$1,508 gross loss')
  assert.equal(await price(), '$120')
  await click('Evaluations')
  await page.getByText('6 / 6 passed').waitFor()
  await shot('evaluations')
  await page.locator('.case summary').first().click()
  await width(375, 780)
  await shot('evaluations-mobile')
  await width(1366, 768)
  await click('Overview')
  await click('Scripted demo')
  await page.getByText('AI Wallet was not detected.', { exact: false }).waitFor()
  await shot('no-wallet')
  await page.keyboard.press('Escape')
  console.log(
    'Dashboard, role isolation, approval, decline, reset, history, evaluations and missing wallet passed',
  )

  // The real AiConnect client sees this fake extension at its public boundary.
  await page.addInitScript(() => {
    globalThis.outgoing = []
    globalThis.aiwallet = {
      isAIWallet: true,
      host: 'extension',
      onLink(cb) {
        globalThis.changeMockAccount = cb
        return () => {}
      },
      async request(method, params, event) {
        if (method === 'status') return { connected: false }
        if (method === 'connect')
          return { connected: true, providerName: 'Fixture', model: 'Atlas test model' }
        if (method === 'disconnect') return
        if (method !== 'chat') throw new Error('Unexpected method')
        globalThis.outgoing.push(params)
        const last = params.messages.at(-1)
        const tool = last.role === 'user'
        const content = tool ? '' : 'Fixture saw the stock report.'
        event({ kind: 'start', providerName: 'Fixture', model: 'Atlas test model' })
        if (!tool) event({ kind: 'text', delta: content })
        return {
          model: 'Atlas test model',
          finishReason: tool ? 'toolCalls' : 'stop',
          message: {
            role: 'assistant',
            content,
            ...(tool ? { toolCalls: [{ id: 'stock', name: 'inventory', arguments: {} }] } : {}),
          },
          usage: { inputTokens: 123, outputTokens: 12, cachedInputTokens: 0 },
        }
      },
    }
  })
  await page.reload()
  await click('Scripted demo')
  await page.getByRole('dialog').getByRole('button', { name: 'Connect AI Wallet' }).click()
  await button('AI Wallet').waitFor()
  await page.getByRole('textbox', { name: 'Ask Atlas' }).fill('What is in stock?')
  await click('Send question')
  await title('Fixture saw')
  await ready()
  assert.equal(await page.evaluate(() => globalThis.outgoing.length), 2)
  await page.locator('.trace').last().click()
  await page.locator('.inline-trace').getByText('270', { exact: true }).waitFor()
  await page.locator('.trace').last().click()
  await role('Warehouse')
  await page.getByRole('textbox', { name: 'Ask Atlas' }).fill('What needs restocking?')
  await click('Send question')
  await title('Fixture saw')
  await ready()
  const last = await page.evaluate(() => globalThis.outgoing.slice(2))
  assert.equal(last.length, 2)
  assert.equal(last[0].messages.filter((m) => m.role === 'user').length, 1)
  assert.deepEqual(
    last[0].tools.map((t) => t.name),
    ['inventory'],
  )
  assert.doesNotMatch(last[1].messages.at(-1).content, /price|cost|gross|\$/i)
  await page.evaluate(() =>
    globalThis.changeMockAccount({ connected: true, providerName: 'Fixture B', model: 'Second model' }),
  )
  await page.getByText('What would you like to check?').waitFor()
  assert.equal(await page.locator('.turn').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'AI Connect extension fixture, streaming, token accounting, account change and data projection passed',
  )
} finally {
  await browser.close()
  await server?.close()
}
