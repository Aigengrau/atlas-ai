import { useEffect, useRef, useState } from 'react'
import type { ProviderSession } from '@tensorpass/aiconnect'
import {
  ChevronDown,
  CircleCheck,
  CircleX,
  FlaskConical,
  Play,
  ShieldCheck,
  History,
  ArrowRight,
} from 'lucide-react'
import { evaluate, type Report, type Score } from './evaluations.ts'
import { scripted } from './demo.ts'
import { duration, TraceDetails } from './shared.tsx'
import { usd, type Audit } from './ledger.ts'

function Result({ score }: { score: Score }) {
  return (
    <details className="case">
      <summary>
        <span className={score.pass ? 'ok' : 'bad'}>
          {score.pass ? <CircleCheck size={18} /> : <CircleX size={18} />}
          {score.pass ? 'Pass' : 'Fail'}
        </span>
        <b>{score.title}</b>
        <span>{score.role}</span>
        <span>{score.run?.trace.length ?? '–'}</span>
        <span>{score.run ? duration(score.run.elapsed) : '–'}</span>
        <span>{score.run?.tokens ?? '–'}</span>
        <ChevronDown size={15} />
      </summary>
      <div className="case-body">
        <div>
          <h3>Expected</h3>
          <p>{score.expect}</p>
          <h3>Actual</h3>
          <p className="answer">{score.run?.answer ?? score.reason}</p>
        </div>
        {score.run && <TraceDetails run={score.run} />}
      </div>
    </details>
  )
}
export function Lab({
  session,
  openWallet,
}: {
  session: ProviderSession | null
  openWallet: () => void
}) {
  const [reports, setReports] = useState<Report[]>([])
  const [progress, setProgress] = useState(0)
  const [running, setRunning] = useState(false)
  const [failed, setFailed] = useState(false)
  const ref = useRef<AbortController | null>(null)
  const [compare, setCompare] = useState(false)
  async function start(provider: ProviderSession) {
    if (ref.current) return
    const controller = new AbortController()
    ref.current = controller
    setRunning(true)
    setFailed(false)
    setProgress(0)
    try {
      const report = await evaluate(provider, controller.signal, () => setProgress((n) => n + 1))
      if (!controller.signal.aborted) setReports((prev) => [report, ...prev].slice(0, 4))
    } catch {
      if (!controller.signal.aborted) setFailed(true)
    } finally {
      if (ref.current === controller) {
        ref.current = null
        setRunning(false)
      }
    }
  }
  useEffect(() => {
    void start(scripted())
    return () => {
      ref.current?.abort()
      ref.current = null
    }
  }, [])
  return (
    <main className="subpage">
      <div className="heading">
        <h1>Evaluations</h1>
        <button className="secondary" disabled={running} onClick={() => start(scripted())}>
          <Play size={15} />
          Run demo suite
        </button>
      </div>
      <p>
        Each case starts from the original catalog. Expand a row to inspect the expected result, model
        response and tool trace.
      </p>
      <div className="compare-row panel">
        <FlaskConical size={22} />
        <div>
          <h3>Compare providers</h3>
          <p>
            Run the four read-only questions with AI Wallet. Switch models in your wallet to compare
            results. Provider limits or charges may apply.
          </p>
        </div>
        {running ? (
          <button className="secondary" onClick={() => ref.current?.abort()}>
            Stop ({progress})
          </button>
        ) : (
          <button className="primary" onClick={() => (session ? setCompare(true) : openWallet())}>
            {session ? 'Use ' + (session.model || 'AI Wallet') : 'Connect AI Wallet'}
          </button>
        )}
      </div>
      {compare && session && (
        <div className="live-check">
          <p>
            Send four questions about fictional data to {session.model || 'your account'}? Each can take
            up to five provider calls.
          </p>
          <button className="secondary" onClick={() => setCompare(false)}>
            Cancel
          </button>
          <button
            className="primary"
            onClick={() => {
              setCompare(false)
              void start(session)
            }}
          >
            Run 4 cases
          </button>
        </div>
      )}
      {failed && <div role="alert">This run failed. Reconnect your provider and try again.</div>}
      {reports.map(({ scores, label }, i) => {
        const count = scores.filter((s) => s.pass).length
        return (
          <section className="panel results" key={reports.length - i}>
            <div className="tabletop">
              <h2>{label}</h2>
              <b className={count === scores.length ? 'ok' : 'bad'}>
                {count} / {scores.length} passed
              </b>
            </div>
            <div className="case-labels">
              <span>Result</span>
              <span>Test case</span>
              <span>Role</span>
              <span>Calls</span>
              <span>Time</span>
              <span>Tokens</span>
            </div>
            {scores.map((score) => (
              <Result score={score} key={score.title} />
            ))}
          </section>
        )
      })}
      <p className="disclaimer">
        Demo results measure scripted behavior through the SDK. Live runs use the same read-only checks.
        Token counts appear only when every response includes usage. Timings include any waits. Up to
        four recent runs are kept in this tab.
      </p>
    </main>
  )
}
export function Activity({ items, back }: { items: readonly Audit[]; back: () => void }) {
  return (
    <main className="subpage">
      <h1>Price history</h1>
      <p>Approved changes to this tab’s price list. November sales remain at their original prices.</p>
      {!items.length && (
        <section className="panel blank">
          <History size={30} />
          <h2>No prices changed yet</h2>
          <p>Review an increase in Ask Atlas. Approved changes will appear here.</p>
          <button className="primary" onClick={back}>
            Go to overview <ArrowRight size={16} />
          </button>
        </section>
      )}
      {items.map((item) => (
        <section className="panel audit" key={item.version}>
          <div className="tabletop">
            <h2>
              <ShieldCheck size={19} /> {item.percent}% increase approved
            </h2>
            <time dateTime={item.at}>{new Date(item.at).toLocaleTimeString()}</time>
          </div>
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Old price</th>
                <th>New price</th>
              </tr>
            </thead>
            <tbody>
              {item.changes.map((c) => (
                <tr key={c.sku}>
                  <td>{c.name}</td>
                  <td>{usd(c.before)}</td>
                  <td>{usd(c.after)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Projected gross profit at November volume increases by <b>{usd(item.impact)}</b>.
          </p>
        </section>
      ))}
    </main>
  )
}
