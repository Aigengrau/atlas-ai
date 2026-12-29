import { useEffect, useRef, type ReactNode } from 'react'
import { X, CircleCheck, ChevronRight, Clock3 } from 'lucide-react'
import { names, type Operation } from './tools.ts'
import type { Run } from './agent.ts'

export const duration = (ms: number) => (ms >= 1000 ? (ms / 1000).toFixed(1) + ' s' : ms + ' ms')
export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal-inner">
        <div className="heading">
          <h2 id="dialog-title">{title}</h2>
          <button className="icon-button" aria-label="Close dialog" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
function pretty(raw: string) {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2)
  } catch {
    return raw
  }
}
export function TraceButton({
  run,
  onClick,
  expanded,
}: {
  run: Run
  onClick: () => void
  expanded: boolean
}) {
  return (
    <button className="trace" aria-expanded={expanded} title="Inspect the run trace" onClick={onClick}>
      <CircleCheck size={15} />
      {run.trace.length === 1 && Object.hasOwn(names, run.trace[0].name)
        ? names[run.trace[0].name as Operation]
        : run.trace.length
          ? run.trace.length + ' tool calls'
          : 'No tool calls'}
      <span>·</span>
      {duration(run.elapsed)}
      <ChevronRight size={14} />
    </button>
  )
}
export function TraceDetails({ run }: { run: Run }) {
  return (
    <div className="trace-info">
      <p>{run.question}</p>
      <dl>
        <dt>Provider</dt>
        <dd>{run.provider === 'atlas-demo' ? 'Scripted demo' : run.provider}</dd>
        <dt>Model</dt>
        <dd>{run.model || 'Unknown'}</dd>
        <dt>Provider requests</dt>
        <dd>{run.requests}</dd>
        <dt>First text</dt>
        <dd>{run.firstText === null ? 'No stream' : duration(run.firstText)}</dd>
        <dt>Elapsed, including review</dt>
        <dd>{duration(run.elapsed)}</dd>
        <dt>Total tokens</dt>
        <dd>{run.tokens ?? (run.provider === 'atlas-demo' ? 'No model used' : 'Not reported')}</dd>
      </dl>
      <h3>Tool activity</h3>
      {run.trace.length === 0 && <p>No tools executed.</p>}
      {run.trace.map((t, i) => (
        <div key={i}>
          <pre>
            {t.name}({JSON.stringify(t.args)})
          </pre>
          <h4>Result</h4>
          <pre>{pretty(t.result ?? 'No result')}</pre>
        </div>
      ))}
    </div>
  )
}
export function Waiting() {
  return (
    <div className="waiting">
      <Clock3 size={15} /> Waiting for an answer…
    </div>
  )
}
