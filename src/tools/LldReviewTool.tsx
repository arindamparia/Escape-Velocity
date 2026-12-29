// Timed 90m Machine Coding (LLD) runner with minute-50 curveball + 10m AI-era Code Review / Bug-Hunt drills.
import { useMemo, useState } from 'preact/hooks'
import { engine, say } from '../lib/app'
import { BUG_HUNTS, LLD_CATALOG } from '../lib/lldDrills'
import { InfoTip } from '../ui/InfoTip'
import { NoteEditor } from '../ui/NoteEditor'
import { Peek } from '../ui/Peek'
import { startTimer, timer } from './timer'

type LldTab = 'lld' | 'bughunt'

function readSpotted(): Set<string> {
  const raw = engine.state.value.notes.find((n) => n.kind === 'free' && n.refId === 'cfg:bughunt_done')?.body
  if (!raw) return new Set()
  try {
    const arr = JSON.parse(raw)
    return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : [])
  } catch {
    return new Set()
  }
}

function MachineCodingPane() {
  const [selectedId, setSelectedId] = useState(LLD_CATALOG[0].id)
  const [checks, setChecks] = useState<Record<string, boolean[]>>({})
  const [forcedReveal, setForcedReveal] = useState<Record<string, boolean>>({})

  const active = LLD_CATALOG.find((p) => p.id === selectedId) ?? LLD_CATALOG[0]
  const t = timer.value
  const refId = `lld:${active.id}`
  const isRunning = t?.kind === 'lld' && t.refId === refId
  const elapsedMin = isRunning && t ? Math.floor((Date.now() - t.startedAt) / 60_000) : 0
  const curveballOpen = !!forcedReveal[active.id] || (isRunning && elapsedMin >= 50)
  const itemChecks = checks[active.id] ?? active.checklist.map(() => false)

  const toggleCheck = (idx: number) => {
    const next = itemChecks.slice()
    next[idx] = !next[idx]
    setChecks((prev) => ({ ...prev, [active.id]: next }))
  }

  return (
    <div class="stack">
      <p class="muted m0">
        Pick a real India fintech machine-coding prompt, start the 90-minute timer, and design for change. A realistic twist lands at minute 50.
      </p>

      <div class="lld-pills" role="group" aria-label="Choose machine coding problem">
        {LLD_CATALOG.map((p) => (
          <button
            key={p.id}
            type="button"
            class="chip lld-pill"
            aria-pressed={p.id === active.id}
            onClick={() => setSelectedId(p.id)}
          >
            <span>{p.company}</span>
            <span class="muted">· W{p.week}</span>
          </button>
        ))}
      </div>

      <section class="card stack" aria-label={active.title}>
        <div class="row row--between" style="gap:0.5rem;flex-wrap:wrap;align-items:baseline">
          <div>
            <p class="eyebrow m0">{active.company} · Week {active.week}</p>
            <h2 class="m0" style="margin-top:0.2rem">{active.title}</h2>
          </div>
          <div class="row" style="gap:0.4rem;flex-wrap:wrap;align-items:center">
            {isRunning ? (
              <span class="chip chip--accent">Running · {elapsedMin}m elapsed</span>
            ) : (
              <button
                type="button"
                class="btn btn--small btn--primary"
                onClick={() => startTimer('lld', 90, { refId, label: `LLD: ${active.title.slice(0, 24)}` })}
              >
                Start 90m LLD timer
              </button>
            )}
          </div>
        </div>

        <div>
          <p class="eyebrow m0" style="margin-bottom:0.25rem">Core requirements</p>
          <ul class="small m0" style="padding-left:1.2rem;display:grid;gap:0.2rem">
            {active.requirements.map((req) => <li key={req}>{req}</li>)}
          </ul>
        </div>

        <p class="small m0"><strong>Concurrency focus:</strong> {active.concurrencyFocus}</p>

        <div class="lld-curveball stack" data-open={curveballOpen ? '1' : '0'}>
          <div class="row row--between" style="gap:0.4rem;flex-wrap:wrap;align-items:center">
            <span class="row" style="gap:0.35rem;align-items:center">
              <strong class="small">Minute-50 curveball</strong>
              <InfoTip
                title="Minute-50 curveball"
                summary="Indian fintech machine-coding rounds (Razorpay, PhonePe, CRED, Groww) routinely inject a new requirement ~50 minutes in to test extensibility."
                rule="Build clean interfaces first so adding a new policy or rule never requires rewriting core classes."
              />
            </span>
            {!curveballOpen ? (
              <button
                type="button"
                class="btn btn--small btn--ghost"
                onClick={() => setForcedReveal((prev) => ({ ...prev, [active.id]: true }))}
              >
                Reveal curveball now
              </button>
            ) : null}
          </div>
          {curveballOpen ? (
            <p class="small m0">{active.curveball50m}</p>
          ) : (
            <p class="small muted m0">Unlocks automatically at 50 minutes into your timer (or reveal early to practice refactoring).</p>
          )}
        </div>

        <div class="stack" style="gap:0.35rem">
          <p class="eyebrow m0">SOLID &amp; concurrency self-check</p>
          <ul class="stack" style="list-style:none;padding:0;margin:0;gap:0.25rem">
            {active.checklist.map((item, idx) => (
              <li key={item}>
                <label class="check small">
                  <input type="checkbox" checked={!!itemChecks[idx]} onChange={() => toggleCheck(idx)} />
                  <span>{item}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>

        <label class="stack" style="gap:0.3rem">
          <span class="small"><strong>Design notes &amp; trade-offs</strong> (saved automatically)</span>
          <NoteEditor
            kind="free"
            refId={refId}
            rows={4}
            placeholder="Key interfaces, locking strategy, what changed after the curveball…"
          />
        </label>
      </section>
    </div>
  )
}

function BugHuntPane() {
  const spotted = useMemo(() => readSpotted(), [engine.state.value.notes])
  const [idx, setIdx] = useState(0)
  const drill = BUG_HUNTS[idx] ?? BUG_HUNTS[0]
  const isDone = spotted.has(drill.id)

  const toggleSpotted = () => {
    const next = new Set(spotted)
    if (next.has(drill.id)) next.delete(drill.id)
    else next.add(drill.id)
    const existing = engine.state.value.notes.find((n) => n.kind === 'free' && n.refId === 'cfg:bughunt_done')
    engine.dispatch('note.upsert', {
      id: existing?.id ?? crypto.randomUUID(),
      kind: 'free',
      refId: 'cfg:bughunt_done',
      body: JSON.stringify([...next]),
    })
    say(next.has(drill.id) ? 'Bug hunt marked spotted.' : 'Marked unsolved.')
  }

  return (
    <div class="stack">
      <div class="row row--between" style="gap:0.5rem;flex-wrap:wrap;align-items:center">
        <span class="row" style="gap:0.4rem;align-items:center">
          <span class="chip mono">{spotted.size} / {BUG_HUNTS.length} spotted</span>
          <InfoTip
            title="AI-era code review round"
            summary="Modern SDE-2 loops test whether you can spot subtle production bugs inside unfamiliar or AI-generated snippets (races, replay holes, retry storms, prompt injection)."
            rule="Take 5–10 minutes to list every failure mode before revealing the Staff fix."
          />
        </span>
        <div class="row" style="gap:0.3rem">
          <button type="button" class="btn btn--small btn--ghost" onClick={() => setIdx((i) => (i - 1 + BUG_HUNTS.length) % BUG_HUNTS.length)}>‹ Prev</button>
          <button type="button" class="btn btn--small btn--ghost" onClick={() => setIdx((i) => (i + 1) % BUG_HUNTS.length)}>Next ›</button>
        </div>
      </div>

      <div class="lld-pills" role="group" aria-label="Choose bug-hunt drill">
        {BUG_HUNTS.map((b, i) => (
          <button
            key={b.id}
            type="button"
            class="chip lld-pill"
            aria-pressed={i === idx}
            data-done={spotted.has(b.id) ? '1' : undefined}
            onClick={() => setIdx(i)}
          >
            <span>{i + 1}. {b.category}</span>
            {spotted.has(b.id) ? <span>✓</span> : null}
          </button>
        ))}
      </div>

      <section class="card stack" aria-label={drill.title}>
        <div class="row row--between" style="gap:0.5rem;flex-wrap:wrap;align-items:center">
          <div>
            <p class="eyebrow m0">{drill.category} · {drill.lang}</p>
            <h2 class="m0" style="margin-top:0.15rem">{drill.title}</h2>
          </div>
          <div class="row" style="gap:0.4rem;flex-wrap:wrap">
            <button
              type="button"
              class="btn btn--small btn--ghost"
              onClick={() => startTimer('dsa', 10, { refId: `bug:${drill.id}`, label: `Bug hunt: ${drill.title.slice(0, 22)}` })}
            >
              10m timer
            </button>
            <button
              type="button"
              class={`btn btn--small${isDone ? '' : ' btn--primary'}`}
              aria-pressed={isDone}
              onClick={toggleSpotted}
            >
              {isDone ? 'Spotted ✓' : 'Mark spotted'}
            </button>
          </div>
        </div>

        <pre class="lld-code mono small"><code>{drill.snippet}</code></pre>
        <p class="small m0"><strong>Review prompt:</strong> {drill.prompt}</p>

        <NoteEditor
          kind="free"
          refId={`bug:${drill.id}`}
          rows={3}
          placeholder="List every bug, race condition, or missing guardrail you spot…"
        />

        <Peek label="Reveal bugs & Staff fix" tried={isDone}>
          <div class="stack" style="gap:0.5rem">
            <div>
              <p class="eyebrow m0" style="margin-bottom:0.2rem">Bugs found</p>
              <ul class="small m0" style="padding-left:1.2rem;display:grid;gap:0.2rem">
                {drill.bugs.map((bug) => <li key={bug}>{bug}</li>)}
              </ul>
            </div>
            <p class="small m0"><strong>Staff fix:</strong> {drill.fix}</p>
            <p class="small muted m0"><strong>Rule to keep:</strong> {drill.takeaway}</p>
          </div>
        </Peek>
      </section>
    </div>
  )
}

export function LldReviewTool({ query }: { query?: Record<string, string> }) {
  const [tab, setTab] = useState<LldTab>(query?.tab === 'bughunt' ? 'bughunt' : 'lld')
  return (
    <div class="stack">
      <div class="tabs" role="tablist" aria-label="LLD and code review mode">
        <button type="button" role="tab" aria-selected={tab === 'lld'} onClick={() => setTab('lld')}>90m Machine Coding</button>
        <button type="button" role="tab" aria-selected={tab === 'bughunt'} onClick={() => setTab('bughunt')}>10m Bug-Hunt Drills</button>
      </div>
      <div role="tabpanel" key={tab} class="guided-step-anim">
        {tab === 'lld' ? <MachineCodingPane /> : <BugHuntPane />}
      </div>
    </div>
  )
}
