import { createRoot } from 'react-dom/client'
import { useRef, useState, useEffect } from 'react'
import { AiConnect, type ConnectionState, type ProviderSession } from '@tensorpass/aiconnect'
import {
  LayoutDashboard,
  FlaskConical,
  History,
  RotateCcw,
  ChevronDown,
  ExternalLink,
  ShieldCheck,
  Wallet,
  Warehouse,
  Check,
  CircleHelp,
} from 'lucide-react'
import { Ledger, type Role } from './ledger.ts'
import { Overview } from './dashboard.tsx'
import { Assistant } from './assistant.tsx'
import { Activity, Lab } from './lab.tsx'
import { Modal } from './shared.tsx'
import './styles.css'

type Page = 'Overview' | 'Evaluations' | 'Price history'
const nav = { Overview: LayoutDashboard, Evaluations: FlaskConical, 'Price history': History }
function App() {
  const [role, setRole] = useState<Role>('Director')
  const [page, setPage] = useState<Page>('Overview')
  const [db, setDb] = useState(() => new Ledger())
  const [change, setChange] = useState(0)
  const [modal, setModal] = useState<'wallet' | 'reset' | 'about' | null>(null)
  const client = useRef<AiConnect | null>(null)
  const [wallet, setWallet] = useState<ConnectionState | null>(null)
  const [session, setSession] = useState<ProviderSession | null>(null)
  const [generation, setGeneration] = useState(0)
  const [problem, setProblem] = useState('')
  const [wantLive, setWantLive] = useState(false)
  const unsubscribe = useRef<(() => void) | undefined>(undefined)
  function openWallet() {
    setModal('wallet')
    setProblem('')
    if (!client.current) {
      try {
        const instance = new AiConnect({
          siteKey: import.meta.env.VITE_TENSORPASS_SITE_KEY,
          freeAnswers: false,
        })
        client.current = instance
        setWallet(instance.state)
        unsubscribe.current = instance.subscribe(setWallet)
      } catch {
        setProblem('Wallet detection is unavailable. Check your browser settings and reload.')
      }
    }
  }
  useEffect(() => () => unsubscribe.current?.(), [])
  useEffect(() => {
    const next = wantLive && wallet?.status === 'connected' ? wallet.session : null
    if (next !== session) {
      setSession(next)
      setGeneration((n) => n + 1)
    }
    if (wantLive && wallet && ['error', 'disconnected', 'noWallet'].includes(wallet.status)) {
      setWantLive(false)
      setProblem('The wallet connection ended. Atlas switched to the scripted demo.')
      setModal('wallet')
    }
  }, [wallet, wantLive, session])
  function switchPage(p: Page) {
    setPage(p)
    window.scrollTo({ top: 0 })
  }
  async function connect() {
    const instance = client.current
    if (!instance) return
    try {
      setProblem('')
      if (instance.state.status !== 'connected') await instance.connect()
      setWallet(instance.state)
      if (instance.state.status === 'connected') {
        setWantLive(true)
        setModal(null)
      } else setProblem('AI Wallet did not connect. Unlock it and approve this site to try again.')
    } catch {
      setProblem('AI Wallet is unavailable. You can continue in demo mode.')
    }
  }
  const isDirector = role === 'Director'
  const overview = page === 'Overview'
  const close = () => setModal(null)
  return (
    <>
      <header>
        <div className="bar">
          <button
            className="brand"
            onClick={() => switchPage('Overview')}
            aria-label="Atlas AI overview"
          >
            <img src="./mark.svg" alt="" />
            Atlas AI
          </button>
          <nav>
            {(Object.keys(nav) as Page[])
              .filter((p) => isDirector || p === 'Overview')
              .map((p) => {
                const Icon = nav[p]
                return (
                  <button
                    key={p}
                    aria-current={page === p ? 'page' : undefined}
                    onClick={() => switchPage(p)}
                  >
                    <Icon size={17} />
                    {p}
                    {p === 'Price history' && db.version > 0 && (
                      <span className="counter">{db.version}</span>
                    )}
                  </button>
                )
              })}
          </nav>
          <div className="bar-right">
            <button
              className="icon-button"
              title="About this demo"
              aria-label="About this demo"
              onClick={() => setModal('about')}
            >
              <CircleHelp />
            </button>
            <button
              className="icon-button"
              title="Reset demo"
              aria-label="Reset demo"
              onClick={() => setModal('reset')}
            >
              <RotateCcw />
            </button>
            <label className="role">
              {isDirector ? <ShieldCheck size={17} /> : <Warehouse size={17} />}
              <select
                value={role}
                aria-label="Switch role"
                onChange={(e) => {
                  setRole(e.target.value as Role)
                  switchPage('Overview')
                }}
              >
                <option>Director</option>
                <option>Warehouse</option>
              </select>
              <ChevronDown size={15} />
            </label>
          </div>
        </div>
      </header>
      <main className="workspace" hidden={!overview}>
        <Overview
          key={'overview:' + role + ':' + Number(db.version === 0)}
          role={role}
          rows={db.rows}
          changed={isDirector ? (db.audit[0]?.changes.map((c) => c.sku) ?? []) : []}
        />
        <Assistant
          key={'chat:' + role + ':' + generation}
          db={db}
          role={role}
          session={session}
          openWallet={openWallet}
          onCommit={() => setChange(change + 1)}
          visible={overview}
        />
      </main>
      {isDirector && (
        <div hidden={page !== 'Evaluations'}>
          <Lab session={session} openWallet={openWallet} />
        </div>
      )}
      {isDirector && page === 'Price history' && (
        <Activity items={db.audit} back={() => switchPage('Overview')} />
      )}
      {modal === 'about' && (
        <Modal title="About Atlas AI" close={close}>
          <p>
            A fictional store, eight products and one question. Can a director fix a loss without
            rewriting last month’s sales?
          </p>
          <p>
            Ask Atlas uses TensorPass AI Connect for tool calls, streaming and approvals. Demo mode runs
            a local script. Connect AI Wallet to ask your own model.
          </p>
          <p>
            Try the price preview, inspect its trace, then switch to Warehouse to see how the available
            tools change. Changing roles clears the chat. Only the Director can run evaluations.
          </p>
          <p>
            This browser demo simulates roles. Real authorization belongs on a server. Use fictional data
            only.
          </p>
          <a
            className="link"
            href="https://github.com/Aigengrau/atlas-ai"
            target="_blank"
            rel="noreferrer"
          >
            Source by Anis Ochilov <ExternalLink size={14} />
          </a>
        </Modal>
      )}
      {modal === 'reset' && (
        <Modal title="Reset this demo?" close={close}>
          <p>
            Restore all eight original prices and clear the current chat and price history. Your wallet
            selection stays the same.
          </p>
          <div className="action-pair">
            <button className="secondary" onClick={close}>
              Cancel
            </button>
            <button
              className="primary"
              onClick={() => {
                setDb(new Ledger())
                setGeneration((n) => n + 1)
                switchPage('Overview')
                close()
              }}
            >
              Reset prices and chat
            </button>
          </div>
        </Modal>
      )}
      {modal === 'wallet' && (
        <Modal title="Choose a provider" close={close}>
          <p>Changing provider clears this chat. The current demo prices stay in place.</p>
          <button
            className="provider"
            onClick={() => {
              setWantLive(false)
              close()
            }}
          >
            <span>
              <b>Scripted demo</b>
              <small>Local responses with real SDK tool calls. No account needed.</small>
            </span>
            {!session && <Check size={19} />}
          </button>
          <div className="wallet-card">
            <h3>
              <Wallet size={18} /> AI Wallet
            </h3>
            <p>
              Use a model from your TensorPass wallet. Questions and allowed tool results go to your
              provider. Usage limits and charges may apply.
            </p>
            {problem && (
              <div role="alert" className="error">
                {problem}
              </div>
            )}
            {!problem && (!wallet || wallet.status === 'checking') && <p>Checking for AI Wallet…</p>}
            {wallet?.status === 'noWallet' ? (
              <>
                <p>
                  AI Wallet was not detected. Open this site in the TensorPass app or install the
                  extension, then reload.
                </p>
                <a
                  className="link"
                  href={client.current?.installUrl || 'https://tensorpass.app/'}
                  target="_blank"
                  rel="noreferrer"
                >
                  Get AI Wallet <ExternalLink size={14} />
                </a>
              </>
            ) : (
              wallet &&
              wallet.status !== 'checking' && (
                <>
                  {wallet.status === 'connected' && (
                    <p>
                      <b>
                        {wallet.providerName} · {wallet.model}
                      </b>
                    </p>
                  )}
                  <button
                    className="primary"
                    onClick={connect}
                    disabled={wallet.status === 'connecting'}
                  >
                    {wallet.status === 'connecting'
                      ? 'Connecting…'
                      : wallet.status === 'connected'
                        ? 'Use connected account'
                        : 'Connect AI Wallet'}
                  </button>
                  {wallet.status === 'connected' && (
                    <button
                      className="link"
                      onClick={async () => {
                        try {
                          setWantLive(false)
                          await client.current?.disconnect()
                          close()
                        } catch {
                          setProblem('Could not disconnect. Check your wallet.')
                        }
                      }}
                    >
                      Disconnect site
                    </button>
                  )}
                </>
              )
            )}
          </div>
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
