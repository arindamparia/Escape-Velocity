import { useEffect, useMemo, useState } from 'preact/hooks'
import { useLocation } from 'preact-iso'
import { estimate, estimateAi, human, KV_PRESETS, validateAiEnvelope, validateEnvelope, type AiEnvelopeInput, type EnvelopeInput, type KvPreset } from '../lib/envelope'

const DEFAULTS: Record<keyof EnvelopeInput, string> = { dailyUsers: '10000000', actionsPerUserPerDay: '5', readsPerWrite: '100', payloadKB: '1', retentionYears: '5', peakFactor: '3' }
const FIELDS: [keyof EnvelopeInput, string, string][] = [
  ['dailyUsers', 'Daily users', 'DAU'], ['actionsPerUserPerDay', 'Actions per user per day', 'reads and writes together'],
  ['readsPerWrite', 'Reads per write', '100 means 100 reads : 1 write'], ['payloadKB', 'Payload size (KB)', 'per item stored and returned'],
  ['retentionYears', 'Retention (years)', 'how long you keep data'], ['peakFactor', 'Peak factor', 'peak as a multiple of the average'],
]

const AI_DEFAULTS: Record<Exclude<keyof AiEnvelopeInput, 'kvPreset'>, string> = {
  dailyRequests: '100000',
  avgInputTokens: '8000',
  avgOutputTokens: '500',
  cacheHitPct: '80',
  inputPricePerM: '3',
  outputPricePerM: '15',
  contextWindowTokens: '128000',
  concurrentReqs: '16',
  decodeTokPerSec: '60',
}

const AI_FIELDS: [Exclude<keyof AiEnvelopeInput, 'kvPreset'>, string, string][] = [
  ['dailyRequests', 'Daily requests', 'turns or agent calls per day'],
  ['avgInputTokens', 'Avg input tokens', 'system prompt + context + history'],
  ['avgOutputTokens', 'Avg output tokens', 'generated answer or tool call'],
  ['cacheHitPct', 'Prefix-cache hit (%)', 'cached input billed at 0.1×'],
  ['inputPricePerM', 'Input $ / 1M tokens', 'provider rate'],
  ['outputPricePerM', 'Output $ / 1M tokens', 'provider rate'],
  ['contextWindowTokens', 'Context window', 'model max tokens'],
  ['concurrentReqs', 'Concurrent requests', 'active KV-cache slots'],
  ['decodeTokPerSec', 'Decode speed (tok/s)', 'output streaming throughput'],
]

function WebScaleLab() {
  const [raw, setRaw] = useState(DEFAULTS)
  const input = useMemo(() => Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v.trim() === '' ? NaN : Number(v)])) as unknown as EnvelopeInput, [raw])
  const error = validateEnvelope(input)
  const result = useMemo(() => (error ? null : estimate(input)), [input, error])
  return (
    <div class="stack">
      <p class="muted m0">Powers of ten, every step shown. 1 day = 86,400 s; 1 KB = 1,000 bytes.</p>
      <form class="card field-row field-row--3" onSubmit={(e) => e.preventDefault()}>
        {FIELDS.map(([k, label, hint]) => (
          <label key={k}>{label}
            <input type="text" inputMode="decimal" value={raw[k]} aria-describedby={`${k}-hint`} onInput={(e) => setRaw((r) => ({ ...r, [k]: (e.target as HTMLInputElement).value }))} />
            <span id={`${k}-hint`} class="small" style="font-weight:400">{hint}</span>
          </label>
        ))}
      </form>
      {error ? <div class="errbox" role="alert">{error}</div> : null}
      {result ? (
        <>
          <div class="evidence">
            <div><strong>{human(result.avgRps, 'rps')}</strong><span>average</span></div>
            <div><strong>{human(result.peakRps, 'rps')}</strong><span>peak</span></div>
            <div><strong>{human(result.storagePerYearBytes, 'bytes')}</strong><span>storage per year</span></div>
            <div><strong>{human(result.bandwidthOutPeakBytesPerSec, 'bytes/s')}</strong><span>bandwidth out, peak</span></div>
          </div>
          <div class="tblwrap">
            <table class="tbl">
              <thead><tr><th>Step</th><th>Working</th><th>Result</th></tr></thead>
              <tbody>{result.steps.map((s) => <tr key={s.label}><td>{s.label}</td><td class="muted">{s.working}</td><td class="mono nowrap">{human(s.value, s.unit)}</td></tr>)}</tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  )
}

function AiInferenceLab() {
  const [raw, setRaw] = useState(AI_DEFAULTS)
  const [kvPreset, setKvPreset] = useState<KvPreset>('70b')
  const input = useMemo(() => ({
    ...Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v.trim() === '' ? NaN : Number(v)])),
    kvPreset,
  }) as AiEnvelopeInput, [raw, kvPreset])
  const error = validateAiEnvelope(input)
  const result = useMemo(() => (error ? null : estimateAi(input)), [input, error])
  const barPct = result ? Math.min(100, Math.max(0, result.contextUsedPct)) : 0
  return (
    <div class="stack">
      <p class="muted m0">Estimate token bills, prefix-cache savings, prefill/decode latency, and FP16 KV-cache VRAM. Every step derived like on paper.</p>
      <form class="card stack" onSubmit={(e) => e.preventDefault()}>
        <div class="field-row field-row--3">
          {AI_FIELDS.map(([k, label, hint]) => (
            <label key={k}>{label}
              <input type="text" inputMode="decimal" value={raw[k]} aria-describedby={`ai-${k}-hint`} onInput={(e) => setRaw((r) => ({ ...r, [k]: (e.target as HTMLInputElement).value }))} />
              <span id={`ai-${k}-hint`} class="small" style="font-weight:400">{hint}</span>
            </label>
          ))}
        </div>
        <label style="max-width:24rem">Self-hosted KV-cache preset
          <select value={kvPreset} onChange={(e) => setKvPreset((e.target as HTMLSelectElement).value as KvPreset)}>
            {(Object.entries(KV_PRESETS) as [KvPreset, { label: string }][]).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}
          </select>
        </label>
      </form>
      {error ? <div class="errbox" role="alert">{error}</div> : null}
      {result ? (
        <>
          <div class="evidence">
            <div><strong>${Math.round(result.monthlyCostCachedUsd).toLocaleString('en-US')}</strong><span>monthly cost (cached)</span></div>
            <div><strong>{result.totalLatencySec.toFixed(1)} s</strong><span>end-to-end latency</span></div>
            <div><strong>{human(result.kvBatchBytes, 'bytes')}</strong><span>concurrent KV-cache</span></div>
            <div><strong>{result.contextUsedPct.toFixed(1)}%</strong><span>context budget used</span></div>
          </div>
          <div class="card stack" style="gap:0.4rem">
            <div class="row row--between small">
              <span><strong>Context window budget</strong></span>
              <span class="mono">{result.contextUsedPct.toFixed(1)}%{result.contextUsedPct > 100 ? ' · exceeds window' : result.contextUsedPct > 65 ? ' · watch context rot' : ''}</span>
            </div>
            <div class="bar" role="progressbar" aria-valuenow={Math.round(barPct)} aria-valuemin={0} aria-valuemax={100} aria-label="Context window used">
              <i style={`width:${barPct}%`} />
            </div>
          </div>
          <div class="tblwrap">
            <table class="tbl">
              <thead><tr><th>Step</th><th>Working</th><th>Result</th></tr></thead>
              <tbody>{result.steps.map((s) => <tr key={s.label}><td>{s.label}</td><td class="muted">{s.working}</td><td class="mono nowrap">{s.display}</td></tr>)}</tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  )
}

export function EnvelopeTool() {
  const { query } = useLocation()
  const [tab, setTab] = useState<'classic' | 'ai'>(() => (query.tab === 'ai' ? 'ai' : 'classic'))
  useEffect(() => {
    if (query.tab === 'ai') setTab('ai')
    else if (query.tab === 'classic' || query.tab === 'web') setTab('classic')
  }, [query.tab])
  return (
    <div class="stack">
      <div class="tabs" role="tablist" aria-label="Estimator mode">
        <button type="button" role="tab" aria-selected={tab === 'classic'} onClick={() => setTab('classic')}>Classic Web Scale</button>
        <button type="button" role="tab" aria-selected={tab === 'ai'} onClick={() => setTab('ai')}>AI &amp; Inference Lab</button>
      </div>
      <div role="tabpanel">
        {tab === 'classic' ? <WebScaleLab /> : <AiInferenceLab />}
      </div>
    </div>
  )
}
