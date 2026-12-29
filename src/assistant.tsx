import { useState, useRef, useEffect } from 'react'
import {
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  Plus,
  TrendingUp,
  ShieldCheck,
  Square,
  RefreshCcw,
  SlidersHorizontal,
  ListFilter,
  PackageOpen,
  ChartNoAxesColumn,
  LockKeyhole,
} from 'lucide-react'
import { GuardStop, type ChatMessage, type ProviderSession } from '@tensorpass/aiconnect'
import { scripted, questions } from './demo.ts'
import { ask, type Run } from './agent.ts'
import { usd, losers, type Proposal, type Role, type Ledger } from './ledger.ts'
import { Spark } from './icons.tsx'
import { TraceButton, TraceDetails, Waiting } from './shared.tsx'
import type { Review } from './tools.ts'

type Pending = { quote: Proposal; finish: (yes: boolean) => void }
function Approval({ quote, finish }: Pending) {
  return (
    <div className="approval" role="group" aria-label="Price review">
      <h3>
        <ShieldCheck size={19} /> Review price change
      </h3>
      <p>
        Raise prices by {quote.percent}% for all {quote.changes.length} products below cost?
      </p>
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th>Now</th>
            <th>Proposed</th>
          </tr>
        </thead>
        <tbody>
          {quote.changes.map((c) => (
            <tr key={c.sku}>
              <td>{c.name}</td>
              <td>{usd(c.before)}</td>
              <td>{usd(c.after)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="impact">
        Projected gain <b>+{usd(quote.impact)}</b>
      </div>
      <p className="fine">At November volume. Applies only to this demo.</p>
      <div className="action-pair">
        <button className="secondary" onClick={() => finish(false)}>
          Decline
        </button>
        <button className="primary" onClick={() => finish(true)}>
          Approve changes
        </button>
      </div>
    </div>
  )
}
function Answer({ run }: { run: Run }) {
  // Use sanitized tool data for the structured result. A live answer stays
  // plain text, including when a model sends markup or links.
  if (
    run.provider === 'atlas-demo' &&
    run.trace[0]?.name === 'margins' &&
    run.answer.includes('gross loss.')
  ) {
    const rows = JSON.parse(run.trace[0].result!).belowCost as {
      sku: string
      name: string
      margin: string
      projectedGross: string
    }[]
    const [first, rest] = run.answer.split('\n\n')[0].split('At November')
    return (
      <>
        <p>
          {first}At November{rest}
        </p>
        <table className="loss-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Margin</th>
              <th>Gross loss</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.sku}>
                <td>{row.name}</td>
                <td>{row.margin}</td>
                <td>{row.projectedGross}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </>
    )
  }
  return <p className="answer">{run.answer}</p>
}
type Props = {
  db: Ledger
  role: Role
  session: ProviderSession | null
  openWallet: () => void
  onCommit: () => void
  visible: boolean
}
export function Assistant({ db, role, session, openWallet, onCommit, visible }: Props) {
  const director = role === 'Director'
  const [runs, setRuns] = useState<Run[]>([])
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState<Pending | null>(null)
  const [busy, setBusy] = useState(false)
  const [inspect, setInspect] = useState<Run | null>(null)
  useEffect(() => {
    if (inspect)
      feed.current
        ?.querySelector('.trace[aria-expanded="true"]')
        ?.closest('.turn')
        ?.scrollIntoView({ block: 'nearest' })
  }, [inspect])
  const [prompts, setPrompts] = useState(false)
  const history = useRef<ChatMessage[][]>([])
  const feed = useRef<HTMLDivElement>(null)
  const active = useRef<AbortController | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const hints = [
    questions.inventory,
    questions.performance,
    ...(director ? [questions.margins, questions.pricing] : ['How much stock is available?']),
  ]
  const review: Review = (quote, signal) =>
    new Promise<boolean>((resolve) => {
      function finish(yes: boolean) {
        signal.removeEventListener('abort', cancel)
        setPending(null)
        resolve(yes)
      }
      function cancel() {
        finish(false)
      }
      if (signal.aborted) return cancel()
      signal.addEventListener('abort', cancel, { once: true })
      setPending({ quote, finish })
    })
  function reset() {
    active.current?.abort()
    active.current = null
    setRuns([])
    history.current = []
    setError('')
    setBusy(false)
    setPending(null)
    setDraft('')
    setPrompts(false)
    input.current?.focus()
  }
  async function submit(value: string, initial = false) {
    const question = value.trim()
    if (!question || active.current) return
    const controller = new AbortController()
    const { signal } = controller
    const version = db.version
    active.current = controller
    setInspect(null)
    setBusy(true)
    setDraft('')
    setPrompts(false)
    setError('')
    const base = runs
    const model = session ?? scripted(initial ? 0 : 21)
    setRuns([
      ...base,
      {
        question,
        answer: '',
        provider: model.providerId,
        model: model.model,
        elapsed: 0,
        tokens: null,
        trace: [],
        requests: 0,
        firstText: null,
      },
    ])
    try {
      const { run, turn } = await ask({
        db,
        role,
        question,
        signal,
        review,
        session: model,
        history: history.current.flat(),
        update: (r) => {
          if (!initial) setRuns([...base, r])
        },
      })
      if (signal.aborted) return
      history.current = [...history.current, turn].slice(-4)
      setRuns([...base, run])
    } catch (e) {
      if (active.current !== controller) return
      setRuns(base)
      setError(
        db.version !== version
          ? 'Prices were updated before the reply stopped. See Price history for the confirmed amounts.'
          : signal.aborted
            ? 'Request stopped.'
            : e instanceof GuardStop
              ? 'AI Connect stopped this ' + e.stage + '. Try a question about the store.'
              : 'The provider could not finish this request. Check the connection or try a shorter question.',
      )
    } finally {
      if (active.current === controller) {
        if (db.version !== version) onCommit()
        setPending(null)
        active.current = null
        setBusy(false)
      }
    }
  }
  useEffect(() => {
    if (!session) void submit(director ? questions.margins : questions.inventory, true)
    return () => {
      active.current?.abort()
      active.current = null
    }
  }, [])
  useEffect(() => {
    const el = feed.current
    if (el && visible) el.scrollTop = el.scrollHeight
  }, [runs, busy, pending, error, visible, prompts])
  const latest = runs.at(-1)
  const prices = losers(db.rows).length > 0
  return (
    <aside className="assistant panel" aria-label="Atlas assistant">
      <div className="assistant-head">
        <h2>
          <Spark />
          Ask Atlas
        </h2>
        <div className="tools">
          <button className="connection" onClick={openWallet} disabled={busy}>
            <i className={session ? 'live' : ''} />
            {session ? 'AI Wallet' : 'Scripted demo'}
            <ChevronDown size={14} />
          </button>
          <button
            className="icon-button"
            aria-label="New conversation"
            title="New conversation"
            onClick={reset}
            disabled={busy}
          >
            <Plus />
          </button>
        </div>
      </div>
      <div className="feed" ref={feed}>
        {!runs.length && (
          <div className="welcome">
            <Spark size={38} />
            <h3>What would you like to check?</h3>
            <p>
              {session
                ? 'Your connected account will receive this question and any permitted tool results.'
                : 'Try a scripted question with fictional store data.'}
            </p>
          </div>
        )}
        {runs.map((run, i) => {
          const last = i === runs.length - 1
          const waiting = busy && last
          return (
            <div className="turn" key={i}>
              <div className="question">{run.question}</div>
              <div className="byline">
                <Spark size={19} />
                Atlas
                {!waiting && (
                  <TraceButton
                    run={run}
                    expanded={inspect === run}
                    onClick={() => setInspect(inspect === run ? null : run)}
                  />
                )}
              </div>
              {waiting ? (
                run.answer ? (
                  <p className="answer">{run.answer}</p>
                ) : (
                  !pending && <Waiting />
                )
              ) : (
                <Answer run={run} />
              )}
              {inspect === run && (
                <section className="inline-trace" aria-label="Run trace">
                  <TraceDetails run={run} />
                </section>
              )}
            </div>
          )
        })}
        {pending && <Approval {...pending} />}
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        {!busy && runs.length > 0 && (
          <div className="followups">
            {director && prices && latest?.question !== questions.pricing && (
              <button className="action" onClick={() => submit(questions.pricing)}>
                <TrendingUp size={17} />
                Preview a 10% price increase
                <ArrowUpRight size={15} />
              </button>
            )}
            {director && (!prices || latest?.question === questions.pricing) && (
              <button onClick={() => submit(questions.margins)}>
                <RefreshCcw size={15} />
                Check margins again
              </button>
            )}
            {latest?.question !== questions.inventory && (
              <button onClick={() => submit(questions.inventory)}>
                <PackageOpen size={16} />
                What needs restocking?
              </button>
            )}
            {latest?.question === questions.inventory && (
              <button onClick={() => submit(questions.performance)}>
                {director ? <ChartNoAxesColumn size={16} /> : <LockKeyhole size={15} />}What was our
                gross margin?
              </button>
            )}
          </div>
        )}
        {(prompts || !runs.length) && !busy && (
          <div className="hints">
            {hints.map((h) => (
              <button key={h} onClick={() => submit(h)}>
                {h}
                <ArrowUpRight size={16} />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="compose">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void submit(draft)
          }}
        >
          <input
            ref={input}
            aria-label="Ask Atlas"
            value={draft}
            maxLength={750}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              session
                ? 'Ask about this store…'
                : director
                  ? 'Ask about sales or stock…'
                  : 'Ask about stock or units sold…'
            }
            disabled={busy}
          />
          <div className="compose-tools">
            <button
              type="button"
              disabled={busy}
              aria-pressed={prompts}
              onClick={() => setPrompts(!prompts)}
            >
              <ListFilter size={15} />
              Prompts
            </button>
            {busy ? (
              <button
                type="button"
                className="send stop"
                onClick={() => active.current?.abort()}
                aria-label="Stop request"
              >
                <Square size={14} fill="currentColor" />
              </button>
            ) : (
              <button className="send" disabled={!draft.trim()} aria-label="Send question">
                <ArrowUp size={19} />
              </button>
            )}
          </div>
        </form>
        <div className="powered">
          <a href="https://github.com/tensorpass/aiconnect" target="_blank" rel="noreferrer">
            TensorPass AI Connect
          </a>
          <span>·</span>
          <button onClick={openWallet} disabled={busy}>
            {session ? 'Live account' : 'Connect AI Wallet'} <SlidersHorizontal size={12} />
          </button>
        </div>
        <span className="sr" role="status">
          {pending ? 'Price change awaiting approval' : busy ? 'Responding' : latest?.answer}
        </span>
      </div>
    </aside>
  )
}
