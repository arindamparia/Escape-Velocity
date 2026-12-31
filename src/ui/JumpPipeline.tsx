import { useState } from 'preact/hooks'
import { engine, say } from '../lib/app'

export type PipelineStage = 'Prep' | 'Intel' | 'Mock' | 'Referred' | 'Loop' | 'Offer'
const STAGES: PipelineStage[] = ['Prep', 'Intel', 'Mock', 'Referred', 'Loop', 'Offer']

export interface PipelineTarget {
  id: string
  wave: 1 | 2 | 3
  company: string
  role: string
  stack: string
  compBand: string
  stage: PipelineStage
  note: string
}

const REF_ID = 'cfg:jump_pipeline'

const WAVE_META: { wave: 1 | 2 | 3; label: string; hint: string }[] = [
  { wave: 1, label: 'Wave 1 · Warm-up & Offer Floor', hint: '₹26–42L · Stable product GCCs & commerce rails' },
  { wave: 2, label: 'Wave 2 · Fintech & Delivery', hint: '₹35–50L · Domain dress-rehearsal (payments, spikes, LLD)' },
  { wave: 3, label: 'Wave 3 · Peak Comp & Stability', hint: '₹48–70L+ · Referrals only, with a competing offer in hand' },
]

export const DEFAULT_PIPELINE: PipelineTarget[] = [
  { id: 'intuit', wave: 1, company: 'Intuit', role: 'SWE-2 / SSE', stack: 'Java · Spring Boot', compBand: '₹32–48L', stage: 'Prep', note: 'Profitable fintech, strong WLB' },
  { id: 'walmart', wave: 1, company: 'Walmart Global Tech', role: 'SDE-2 / SDE-3', stack: 'Java · Spring Boot', compBand: '₹26–40L', stage: 'Prep', note: 'Commerce domain match' },
  { id: 'visa', wave: 1, company: 'Visa', role: 'SSE Backend', stack: 'Java · Go', compBand: '₹26–40L', stage: 'Prep', note: 'Payment rails, low volatility' },
  { id: 'mastercard', wave: 1, company: 'Mastercard', role: 'SSE Backend', stack: 'Java · Spring Boot', compBand: '₹26–40L', stage: 'Prep', note: 'Global card network' },
  { id: 'oci', wave: 1, company: 'Oracle Cloud (OCI)', role: 'IC2 / IC3', stack: 'Java · Go', compBand: '₹35–55L', stage: 'Prep', note: 'Core distributed infra' },
  { id: 'razorpay', wave: 2, company: 'Razorpay', role: 'SDE-2', stack: 'Go · Java', compBand: '₹35–50L', stage: 'Prep', note: 'Payments, idempotency, LLD' },
  { id: 'phonepe', wave: 2, company: 'PhonePe', role: 'SDE-2', stack: 'Java · Go', compBand: '₹35–50L', stage: 'Prep', note: 'High-scale UPI & LLD' },
  { id: 'swiggy', wave: 2, company: 'Swiggy', role: 'SDE-2', stack: 'Go · Java', compBand: '₹35–48L', stage: 'Prep', note: 'DoorDash dress rehearsal' },
  { id: 'flipkart', wave: 2, company: 'Flipkart', role: 'SDE-2', stack: 'Java · Go', compBand: '₹35–50L', stage: 'Prep', note: 'Commerce + machine coding' },
  { id: 'doordash', wave: 3, company: 'DoorDash', role: 'E4 (SDE-2)', stack: 'Go · Kotlin · Java', compBand: '₹50–65L+', stage: 'Intel', note: 'Friend referral — save for Week 9–10 after 1 mock' },
  { id: 'atlassian', wave: 3, company: 'Atlassian', role: 'P40 Backend', stack: 'Java · Go · Kotlin', compBand: '₹42–60L', stage: 'Prep', note: 'Profitable B2B SaaS' },
  { id: 'uber', wave: 3, company: 'Uber', role: 'SDE-2', stack: 'Go · Java', compBand: '₹50–75L', stage: 'Prep', note: 'Deep Go systems & geo' },
  { id: 'stripe', wave: 3, company: 'Stripe', role: 'L2 / L3', stack: 'Go · Java · Ruby', compBand: '₹60–90L+', stage: 'Prep', note: 'API rigor & payments' },
  { id: 'rubrik', wave: 3, company: 'Rubrik', role: 'SWE Backend', stack: 'Go · Java', compBand: '₹55–80L+', stage: 'Prep', note: 'Distributed storage & IAM' },
]

function loadPipeline(raw: string | undefined): PipelineTarget[] {
  if (!raw) return DEFAULT_PIPELINE
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || !parsed.length) return DEFAULT_PIPELINE
    return parsed.filter((x): x is PipelineTarget =>
      x && typeof x.id === 'string' && typeof x.company === 'string' && (x.wave === 1 || x.wave === 2 || x.wave === 3),
    )
  } catch {
    return DEFAULT_PIPELINE
  }
}

export function JumpPipeline() {
  const existing = engine.state.value.notes.find((n) => n.kind === 'free' && n.refId === REF_ID)
  const items = loadPipeline(existing?.body)
  const [adding, setAdding] = useState(false)
  const [company, setCompany] = useState('')
  const [wave, setWave] = useState<1 | 2 | 3>(1)
  const [compBand, setCompBand] = useState('')
  const [note, setNote] = useState('')

  const persist = (next: PipelineTarget[], msg?: string) => {
    engine.dispatch('note.upsert', {
      id: existing?.id ?? crypto.randomUUID(),
      kind: 'free',
      refId: REF_ID,
      body: JSON.stringify(next),
    })
    if (msg) say(msg, 2400)
  }

  const updateItem = (id: string, patch: Partial<PipelineTarget>) => {
    persist(items.map((x) => (x.id === id ? { ...x, ...patch } : x)))
  }

  const removeItem = (id: string) => {
    persist(items.filter((x) => x.id !== id), 'Removed from pipeline.')
  }

  const addItem = (e: Event) => {
    e.preventDefault()
    const name = company.trim()
    if (!name) return
    const next: PipelineTarget = {
      id: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`,
      wave,
      company: name,
      role: 'SDE-2',
      stack: 'Go / Java',
      compBand: compBand.trim() || '—',
      stage: 'Prep',
      note: note.trim(),
    }
    persist([...items, next], `Added ${name} to Wave ${wave}.`)
    setCompany('')
    setCompBand('')
    setNote('')
    setAdding(false)
  }

  const activeCount = items.filter((x) => x.stage !== 'Prep').length
  const offerCount = items.filter((x) => x.stage === 'Offer').length

  return (
    <section class="card stack" aria-label="3-Wave target and referral pipeline">
      <div class="row row--between" style="align-items:baseline;gap:0.5rem">
        <div>
          <p class="eyebrow m0">Job jump tracker</p>
          <h2 style="font-size:1.2rem;margin:0.15rem 0 0">3-Wave target &amp; referral pipeline</h2>
        </div>
        <div class="row" style="gap:0.4rem">
          <span class="chip">{activeCount} active</span>
          {offerCount ? <span class="chip chip--accent">{offerCount} offer{offerCount === 1 ? '' : 's'}</span> : null}
          <button type="button" class="btn btn--small" onClick={() => setAdding((v) => !v)}>{adding ? 'Close' : '+ Add company'}</button>
        </div>
      </div>
      <p class="small muted m0">Don’t burn Wave 3 referrals early. Warm up on Wave 1, sharpen LLD on Wave 2, then activate DoorDash &amp; peak-tier referrals with a competing offer in hand.</p>

      {adding ? (
        <form class="pipeline-add" onSubmit={addItem}>
          <input type="text" placeholder="Company" value={company} onInput={(e) => setCompany((e.target as HTMLInputElement).value)} required />
          <select value={String(wave)} onChange={(e) => setWave(Number((e.target as HTMLSelectElement).value) as 1 | 2 | 3)} aria-label="Wave">
            <option value="1">Wave 1</option>
            <option value="2">Wave 2</option>
            <option value="3">Wave 3</option>
          </select>
          <input type="text" placeholder="Comp band (e.g. ₹35–50L)" value={compBand} onInput={(e) => setCompBand((e.target as HTMLInputElement).value)} />
          <input type="text" placeholder="Referral / intel note" value={note} onInput={(e) => setNote((e.target as HTMLInputElement).value)} />
          <button type="submit" class="btn btn--primary btn--small">Add</button>
        </form>
      ) : null}

      <div class="stack" style="gap:1rem">
        {WAVE_META.map((wm) => {
          const rows = items.filter((x) => x.wave === wm.wave)
          if (!rows.length) return null
          return (
            <div key={wm.wave} class="stack" style="gap:0.35rem">
              <div class="row row--between" style="align-items:baseline;gap:0.4rem">
                <p class="eyebrow m0">{wm.label}</p>
                <span class="small muted">{wm.hint}</span>
              </div>
              <div class="pipeline-list">
                {rows.map((r) => (
                  <div key={r.id} class="pipeline-row">
                    <div class="pipeline-row__main">
                      <strong>{r.company}</strong>{' '}
                      <span class="small muted">{r.role} · {r.stack} · {r.compBand}</span>
                    </div>
                    <div class="pipeline-row__controls">
                      <select
                        aria-label={`Stage for ${r.company}`}
                        value={r.stage}
                        onChange={(e) => updateItem(r.id, { stage: (e.target as HTMLSelectElement).value as PipelineStage })}
                      >
                        {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <input
                        type="text"
                        aria-label={`Referral or note for ${r.company}`}
                        defaultValue={r.note}
                        placeholder="Referral contact / note"
                        onBlur={(e) => {
                          const v = (e.target as HTMLInputElement).value.trim()
                          if (v !== r.note) updateItem(r.id, { note: v })
                        }}
                      />
                      <button type="button" class="btn btn--ghost btn--small" aria-label={`Remove ${r.company}`} title="Remove" onClick={() => removeItem(r.id)}>×</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <div class="row row--between" style="margin-top:0.25rem">
        <span class="small muted">Synced privately with your notes.</span>
        <button type="button" class="btn btn--ghost btn--small" onClick={() => { if (confirm('Reset target list to the default 3 waves?')) persist(DEFAULT_PIPELINE, 'Pipeline reset.') }}>Reset defaults</button>
      </div>
    </section>
  )
}
