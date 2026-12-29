import { signal } from '@preact/signals'
import { useState } from 'preact/hooks'
import { engine, say } from '../lib/app'
import { today } from '../lib/clock'
import { MOCK_CRITERIA, MOCK_MINUTES, pickMockDesign, pickPrompts, revealedPrompts, scoreTotal, validScores, type MockMode } from '../lib/mock'
import { plan } from '../lib/plan'
import { dayInfo } from '../lib/today'
import { useNow, usePage, useDesigns } from '../ui/hooks'
import { Icon } from '../ui/Icon'
import { InfoTip } from '../ui/InfoTip'
import { startTimer, stopTimer, timer } from './timer'

interface CritiqueResult {
  summary: string
  strengths: string[]
  gaps: string[]
  followUps: [string, string]
  suggestedScores: [number, number, number, number, number, number]
  mode: 'ai' | 'local'
}

interface MockRun {
  runId: string
  designId: string
  startedAt: number
  prompts: [string, string]
  notes?: string
  critique?: CritiqueResult | null
}

const KEY = 'ev:mock'
const load = (): MockRun | null => { try { const r = localStorage.getItem(KEY); return r ? (JSON.parse(r) as MockRun) : null } catch { return null } }
const run = signal<MockRun | null>(load())
const save = (r: MockRun | null) => { run.value = r; try { r ? localStorage.setItem(KEY, JSON.stringify(r)) : localStorage.removeItem(KEY) } catch { /* in memory only */ } }

async function requestCritique(
  designName: string,
  designTeaches: string | undefined,
  designDerive: string | undefined,
  notes: string,
  phase: 'probe' | 'grade',
): Promise<CritiqueResult> {
  const res = await fetch('/api/ai/mock-critique', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ designName, designTeaches, designDerive, notes, phase }),
  })
  const data = (await res.json().catch(() => null)) as (CritiqueResult & { error?: { message?: string } }) | null
  if (!res.ok || !data || !Array.isArray(data.followUps)) {
    throw new Error(data?.error?.message || `Critique failed (${res.status})`)
  }
  return data
}

function CritiqueCard({
  critique,
  onUseProbes,
  onApplyScores,
}: {
  critique: CritiqueResult
  onUseProbes?: (probes: [string, string]) => void
  onApplyScores?: (scores: [number, number, number, number, number, number]) => void
}) {
  return (
    <section class="card stack mock-critique" aria-label="Staff interviewer critique">
      <div class="row row--between" style="gap:0.4rem;flex-wrap:wrap;align-items:center">
        <span class="eyebrow m0">Staff interviewer · {critique.mode === 'ai' ? 'AI critique' : 'local rubric check'}</span>
        <span class="chip mono">{scoreTotal(critique.suggestedScores)} / 30 est.</span>
      </div>
      <p class="small m0">{critique.summary}</p>
      {critique.strengths.length ? (
        <div>
          <p class="eyebrow m0" style="margin-bottom:0.2rem">Strengths</p>
          <ul class="small m0" style="padding-left:1.1rem">
            {critique.strengths.map((s) => <li key={s}>{s}</li>)}
          </ul>
        </div>
      ) : null}
      {critique.gaps.length ? (
        <div>
          <p class="eyebrow m0" style="margin-bottom:0.2rem">Gaps to address</p>
          <ul class="small m0" style="padding-left:1.1rem">
            {critique.gaps.map((g) => <li key={g}>{g}</li>)}
          </ul>
        </div>
      ) : null}
      <div>
        <p class="eyebrow m0" style="margin-bottom:0.2rem">Targeted follow-ups</p>
        <ol class="small m0" style="padding-left:1.2rem">
          {critique.followUps.map((f) => <li key={f}>{f}</li>)}
        </ol>
      </div>
      <div class="row" style="gap:0.45rem;flex-wrap:wrap">
        {onUseProbes ? (
          <button type="button" class="btn btn--small" onClick={() => onUseProbes(critique.followUps)}>
            Use as active follow-ups
          </button>
        ) : null}
        {onApplyScores ? (
          <button type="button" class="btn btn--small btn--primary" onClick={() => onApplyScores(critique.suggestedScores)}>
            Apply suggested scores
          </button>
        ) : null}
      </div>
    </section>
  )
}

export function MockTool() {
  const study = usePage('study')
  const { byId, list } = useDesigns()
  const now = useNow(1000)
  const [mode, setMode] = useState<MockMode>('unseen')
  const [scores, setScores] = useState<number[]>([0, 0, 0, 0, 0, 0])
  const [busy, setBusy] = useState(false)
  const [errMsg, setErrMsg] = useState<string | null>(null)
  const r = run.value
  const t = timer.value
  const state = engine.state.value

  if (!r) {
    return (
      <div class="stack">
        <p class="muted">A random design, 45 minutes, out loud. A follow-up constraint lands at 20 and 35 minutes. Jot down your architecture notes to get Staff-level probes and rubric scoring.</p>
        <div class="card stack">
          <div class="row" role="group" aria-label="Which designs">
            {(['unseen', 'attempted', 'any'] as const).map((m) => <button key={m} type="button" class="chip" aria-pressed={mode === m} onClick={() => setMode(m)}>{m === 'unseen' ? 'Unseen design' : m === 'attempted' ? 'One I’ve attempted' : 'Any'}</button>)}
          </div>
          <div class="row">
            <button type="button" class="btn btn--primary btn--big" disabled={!study || !list.length} onClick={() => {
              const status = new Map(state.designStatus.map((d) => [d.designId, d.status]))
              const id = pickMockDesign(mode, list.map((d) => d.id), status)
              if (!id || !study) return
              const runId = Date.now().toString(36)
              setErrMsg(null)
              save({ runId, designId: id, startedAt: Date.now(), prompts: pickPrompts(study.breakIt), notes: '', critique: null })
              startTimer('mock', MOCK_MINUTES, { refId: `mock:${runId}`, label: 'Mock' })
            }}><Icon name="play" /> Pick a design and start</button>
          </div>
        </div>
      </div>
    )
  }

  const d = byId.get(r.designId)
  const notes = r.notes ?? ''
  const elapsed = now - r.startedAt
  const over = elapsed >= MOCK_MINUTES * 60_000 || (t?.refId !== `mock:${r.runId}`)
  const shown = revealedPrompts(elapsed, r.prompts)
  const canAsk = notes.trim().length >= 15 && !busy

  const askInterviewer = async (phase: 'probe' | 'grade') => {
    setBusy(true)
    setErrMsg(null)
    try {
      const critique = await requestCritique(d?.name ?? r.designId, d?.teaches, d?.derive, notes, phase)
      save({ ...r, critique })
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'Could not run critique')
    } finally {
      setBusy(false)
    }
  }

  if (!over) {
    return (
      <div class="stack">
        <div class="card hero stack">
          <p class="eyebrow">Mock in progress</p>
          <h2 class="m0">Design: {d?.name ?? r.designId}</h2>
          <p class="muted">Requirements, entities, API, high-level design, deep dives. Out loud.</p>
          {shown.map((p, i) => <div class="card" key={i} role="alert"><p class="eyebrow">Follow-up {i + 1}</p><p style="margin:0;font-size:1.15rem;text-transform:capitalize"><strong>{p}</strong>: redesign for it.</p></div>)}
          {shown.length < 2 ? <p class="small muted">Next follow-up at {shown.length === 0 ? 20 : 35} minutes.</p> : null}
          <label class="stack" style="gap:0.35rem">
            <span class="row" style="gap:0.35rem;align-items:center">
              <strong class="small">Architecture notes &amp; trade-offs</strong>
              <InfoTip
                title="AI Staff Interviewer"
                summary="Write your key decisions (requirements, scale numbers, API/DB schema, caching/sharding, failure modes, and cost). Ask the interviewer to probe what you missed."
                rule="Uses your OpenAI key when configured; otherwise runs a fast local rubric check with zero quota cost."
              />
            </span>
            <textarea
              rows={6}
              value={notes}
              placeholder="Requirements & scale (RPS, storage, p99)…&#10;API & data model…&#10;Bottlenecks, caching, sharding…&#10;Failure modes, idempotency, retries & cost…"
              onInput={(e) => save({ ...r, notes: (e.target as HTMLTextAreaElement).value })}
            />
          </label>
          {errMsg ? <p class="small" role="alert" style="color:var(--warn)">{errMsg}</p> : null}
          <div class="row" style="gap:0.5rem;flex-wrap:wrap">
            <button type="button" class="btn btn--small btn--primary" disabled={!canAsk} onClick={() => void askInterviewer('probe')}>
              {busy ? 'Reviewing…' : 'Ask AI Staff Interviewer'}
            </button>
            <button type="button" class="btn btn--ghost btn--small" onClick={() => { stopTimer(); save(null) }}>Abandon</button>
          </div>
          {r.critique ? (
            <CritiqueCard
              critique={r.critique}
              onUseProbes={(probes) => { save({ ...r, prompts: probes }); say('Swapped into active follow-up prompts.') }}
            />
          ) : null}
        </div>
      </div>
    )
  }

  const mockTask = plan.tasks.find((x) => x.week === dayInfo(today.value).week && x.type === 'mock' && !engine.doneSet.value.has(x.id))
  return (
    <div class="stack">
      <div class="card stack">
        <p class="eyebrow">Score yourself: 1 (weak) to 5 (strong)</p>
        <h2 class="m0">{d?.name ?? r.designId}</h2>
        {notes.trim().length >= 15 ? (
          <div class="stack" style="gap:0.5rem">
            {!r.critique ? (
              <div>
                <button type="button" class="btn btn--small" disabled={busy} onClick={() => void askInterviewer('grade')}>
                  {busy ? 'Grading…' : 'Get AI rubric critique'}
                </button>
              </div>
            ) : (
              <CritiqueCard
                critique={r.critique}
                onApplyScores={(suggested) => { setScores([...suggested]); say('Suggested scores applied — review before saving.') }}
              />
            )}
            {errMsg ? <p class="small" role="alert" style="color:var(--warn)">{errMsg}</p> : null}
          </div>
        ) : null}
        {MOCK_CRITERIA.map((c, i) => (
          <div key={c} class="row row--between">
            <span>{c}</span>
            <span class="row" role="group" aria-label={c} style="gap:0.3rem">
              {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" class="chip mono" aria-pressed={scores[i] === n} onClick={() => setScores((s) => s.map((v, j) => (j === i ? n : v)))}>{n}</button>)}
            </span>
          </div>
        ))}
        <p class="mono"><strong>{scoreTotal(scores)}</strong> / 30</p>
        <div class="row">
          <button type="button" class="btn btn--primary" disabled={!validScores(scores)} onClick={() => {
            const week = dayInfo(today.value).week
            const prev = state.weekLog.find((w) => w.week === week)?.mockScore
            engine.dispatch('week.set', { week, mockScore: `${prev ? `${prev}; ` : ''}${d?.name ?? r.designId} ${scoreTotal(scores)}/30` })
            if (mockTask) engine.dispatch('task.set', { taskId: mockTask.id, done: true })
            if (t?.refId === `mock:${r.runId}`) stopTimer()
            save(null)
            setScores([0, 0, 0, 0, 0, 0])
            say(`Mock logged: ${scoreTotal(scores)}/30.${mockTask ? ' Mock task ticked.' : ''}`, 3600)
          }}>Save to this week’s scorecard</button>
          <button type="button" class="btn btn--ghost" onClick={() => { save(null); setScores([0, 0, 0, 0, 0, 0]) }}>Discard</button>
        </div>
      </div>
    </div>
  )
}
