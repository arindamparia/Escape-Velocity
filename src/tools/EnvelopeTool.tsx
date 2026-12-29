import { useEffect, useMemo, useState } from 'preact/hooks'
import { useLocation } from 'preact-iso'
import {
  AI_PRESETS, analyzeWebBottlenecks, estimate, estimateAi, estimateQueueTail, estimateStorageRing,
  GPU_TARGETS, human, KV_PRECISIONS, KV_PRESETS, QUEUE_PRESETS, STORAGE_PRESETS,
  validateAiEnvelope, validateEnvelope, WEB_PRESETS,
  type AiEnvelopeInput, type EnvelopeInput, type GpuTarget, type KvPrecision,
  type KvPreset, type QueueTailInput, type StorageRingInput,
} from '../lib/envelope'
import { InfoTip } from '../ui/InfoTip'
import { AiVisualPanels, QueueVisualPanels, StorageRingVisuals, useAnimatedValue, WebFlowCanvas } from './EnvelopeVisuals'

type Tab = 'classic' | 'ai' | 'queue' | 'storage'

const sliderPct = (val: number, min: number, max: number) =>
  `${Math.min(100, Math.max(0, ((val - min) / Math.max(0.0001, max - min)) * 100)).toFixed(1)}%`

const DEFAULTS: Record<keyof EnvelopeInput, string> = {
  dailyUsers: '10000000', actionsPerUserPerDay: '5', readsPerWrite: '100', payloadKB: '1', retentionYears: '5', peakFactor: '3',
}
const SLIDERS: Record<keyof EnvelopeInput, { min: number; max: number; step: number }> = {
  dailyUsers: { min: 10_000, max: 100_000_000, step: 10_000 },
  actionsPerUserPerDay: { min: 1, max: 100, step: 1 },
  readsPerWrite: { min: 0, max: 500, step: 1 },
  payloadKB: { min: 0.1, max: 500, step: 0.5 },
  retentionYears: { min: 1, max: 10, step: 1 },
  peakFactor: { min: 1, max: 25, step: 1 },
}
const FIELDS: [keyof EnvelopeInput, string, string, { summary: string; rule: string }][] = [
  ['dailyUsers', 'Daily users', 'DAU', { summary: 'Unique active users over a 24-hour window.', rule: 'Think in orders of magnitude: 1M, 10M, 100M DAU.' }],
  ['actionsPerUserPerDay', 'Actions per user per day', 'reads and writes together', { summary: 'Total API calls (reads + writes) an average user triggers per day.', rule: '1M DAU × 86 actions/day ≈ 1,000 req/s average.' }],
  ['readsPerWrite', 'Reads per write', '100 means 100 reads : 1 write', { summary: 'Ratio of read operations to each write operation.', rule: 'Social feeds sit around 20:1–100:1; chat & payments are closer to 2:1–5:1.' }],
  ['payloadKB', 'Payload size (KB)', 'per item stored and returned', { summary: 'Average serialized size of one row or response object (1 KB = 1,000 bytes).', rule: 'JSON metadata is ~1 KB; feed items with thumbnails jump to 50–150 KB.' }],
  ['retentionYears', 'Retention (years)', 'how long you keep data', { summary: 'Years of primary data kept online before deletion or archival.', rule: 'Compliance ledgers often require 7 years; logs/feeds can tier after 1–3 years.' }],
  ['peakFactor', 'Peak factor', 'peak as a multiple of the average', { summary: 'Multiplier from daily average RPS to busy-hour or burst RPS.', rule: 'Use 3× for normal diurnal peaks, 10–25× for flash sales or breaking news.' }],
]

const AI_DEFAULTS: Record<Exclude<keyof AiEnvelopeInput, 'kvPreset' | 'kvPrecision' | 'gpuTarget'>, string> = {
  dailyRequests: '100000', avgInputTokens: '8000', avgOutputTokens: '500', cacheHitPct: '80',
  inputPricePerM: '3', outputPricePerM: '15', contextWindowTokens: '128000', concurrentReqs: '16', decodeTokPerSec: '60',
}
const AI_SLIDERS: Partial<Record<Exclude<keyof AiEnvelopeInput, 'kvPreset' | 'kvPrecision' | 'gpuTarget'>, { min: number; max: number; step: number }>> = {
  dailyRequests: { min: 1_000, max: 2_000_000, step: 1_000 },
  avgInputTokens: { min: 200, max: 128_000, step: 200 },
  avgOutputTokens: { min: 50, max: 8_000, step: 50 },
  cacheHitPct: { min: 0, max: 95, step: 1 },
  concurrentReqs: { min: 1, max: 512, step: 1 },
  decodeTokPerSec: { min: 10, max: 200, step: 5 },
}
const AI_FIELDS: [Exclude<keyof AiEnvelopeInput, 'kvPreset' | 'kvPrecision' | 'gpuTarget'>, string, string, { summary: string; rule: string }?][] = [
  ['dailyRequests', 'Daily requests', 'turns or agent calls per day'],
  ['avgInputTokens', 'Avg input tokens', 'system prompt + context + history'],
  ['avgOutputTokens', 'Avg output tokens', 'generated answer or tool call'],
  ['cacheHitPct', 'Prefix-cache hit (%)', 'cached input billed at 0.1×', { summary: 'Share of input tokens matching a cached prefix (system prompt, docs, history).', rule: 'Place stable prompts at the top to reliably hit 60–90% cache reuse.' }],
  ['inputPricePerM', 'Input $ / 1M tokens', 'provider rate'],
  ['outputPricePerM', 'Output $ / 1M tokens', 'provider rate'],
  ['contextWindowTokens', 'Context window', 'model max tokens'],
  ['concurrentReqs', 'Concurrent requests', 'active KV-cache slots', { summary: 'Active requests occupying GPU KV-cache memory at the same instant.', rule: 'Batch size drives both VRAM pressure and Roofline GPU efficiency.' }],
  ['decodeTokPerSec', 'Decode speed (tok/s)', 'output streaming throughput', { summary: 'Steady-state output token generation rate per stream.', rule: 'Humans read ~4–6 tok/s; 40–100 tok/s feels snappy for interactive apps.' }],
]

function CopyBtn({ build }: { build: () => string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(build()) } catch { /* clipboard may be blocked */ }
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }
  return <button type="button" class="btn btn--small" onClick={copy}>{copied ? 'Copied' : 'Copy summary'}</button>
}

function WebScaleLab() {
  const [raw, setRaw] = useState(DEFAULTS)
  const [activePresetId, setActivePresetId] = useState<string | null>(null)
  const [cacheHitPct, setCacheHitPct] = useState(80)
  const [cacheOutage, setCacheOutage] = useState(false)
  const [flashSurge, setFlashSurge] = useState(false)

  const baseInput = useMemo(() => Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v.trim() === '' ? NaN : Number(v)])) as unknown as EnvelopeInput, [raw])
  const error = validateEnvelope(baseInput)
  const effectiveInput = useMemo(() => (error || !flashSurge ? baseInput : { ...baseInput, peakFactor: baseInput.peakFactor * 5 }), [baseInput, error, flashSurge])
  const effectiveCacheHit = cacheOutage ? 0 : cacheHitPct

  const result = useMemo(() => (error ? null : estimate(effectiveInput)), [effectiveInput, error])
  const analysis = useMemo(() => (result ? analyzeWebBottlenecks(effectiveInput, result, effectiveCacheHit / 100) : null), [effectiveInput, result, effectiveCacheHit])

  const animAvg = useAnimatedValue(result?.avgRps ?? 0)
  const animPeak = useAnimatedValue(result?.peakRps ?? 0)
  const animStore = useAnimatedValue(result?.storagePerYearBytes ?? 0)
  const animBw = useAnimatedValue(result?.bandwidthOutPeakBytesPerSec ?? 0)

  const applyPreset = (id: string, p: EnvelopeInput) => {
    setActivePresetId(id)
    setRaw(Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)])) as Record<keyof EnvelopeInput, string>)
  }

  return (
    <div class="stack">
      <div class="row row--between" style="flex-wrap:wrap;gap:0.5rem">
        <p class="muted m0">Powers of ten, every step shown. 1 day = 86,400 s; 1 KB = 1,000 bytes.</p>
        {result && analysis ? (
          <CopyBtn build={() => `Web Scale Estimate: ${human(result.avgRps, 'rps')} avg / ${human(result.peakRps, 'rps')} peak | Storage: ${human(result.storagePerYearBytes, 'bytes')}/yr (${human(analysis.indexedTotalBytes, 'bytes')} retained w/ 3x repl + idx) | Peak egress: ${human(result.bandwidthOutPeakBytesPerSec, 'bytes/s')} | First bottleneck: ${analysis.firstBottleneck.component}`} />
        ) : null}
      </div>

      <div class="env-presets" aria-label="Workload presets">
        {WEB_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            class="env-preset"
            aria-pressed={activePresetId === p.id}
            onClick={() => applyPreset(p.id, p.input)}
          >
            <strong>{p.label}</strong>
            <span>{p.note}</span>
          </button>
        ))}
      </div>

      <form class="card stack" onSubmit={(e) => e.preventDefault()}>
        <div class="field-row field-row--3">
          {FIELDS.map(([k, label, hint, info]) => {
            const s = SLIDERS[k]
            const num = Number(raw[k])
            const safeVal = Number.isFinite(num) ? Math.min(s.max, Math.max(s.min, num)) : s.min
            const inputId = `env-web-${k}`
            return (
              <div key={k} class="env-field">
                <div class="env-field__head">
                  <label htmlFor={inputId}>{label}</label>
                  <InfoTip title={label} summary={info.summary} rule={info.rule} />
                </div>
                <input
                  id={inputId}
                  type="text"
                  inputMode="decimal"
                  value={raw[k]}
                  aria-describedby={`${k}-hint`}
                  onInput={(e) => {
                    setActivePresetId(null)
                    setRaw((r) => ({ ...r, [k]: (e.target as HTMLInputElement).value }))
                  }}
                />
                <span id={`${k}-hint`} class="small muted">{hint}</span>
                <input
                  type="range"
                  class="env-slider"
                  style={`--pct:${sliderPct(safeVal, s.min, s.max)}`}
                  aria-label={`${label} slider`}
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={safeVal}
                  onInput={(e) => {
                    setActivePresetId(null)
                    setRaw((r) => ({ ...r, [k]: (e.target as HTMLInputElement).value }))
                  }}
                />
              </div>
            )
          })}
        </div>

        <div class="env-chaos-bar">
          <div class="env-inline-slider__main">
            <span class="row" style="gap:0.35rem;align-items:center">
              <span class="small"><strong>Assumed cache hit rate:</strong> <span class="mono">{effectiveCacheHit}%</span></span>
              <InfoTip
                title="Cache hit rate"
                summary="Percentage of read requests served directly from Redis without touching Postgres."
                rule="Even dropping from 95% to 80% multiplies database read traffic by 4×."
              />
            </span>
            <input
              type="range"
              class="env-slider"
              style={`--pct:${sliderPct(effectiveCacheHit, 0, 98)}`}
              aria-label="Assumed cache hit rate"
              min={0}
              max={98}
              step={1}
              value={effectiveCacheHit}
              disabled={cacheOutage}
              onInput={(e) => setCacheHitPct(Number((e.target as HTMLInputElement).value))}
            />
          </div>
          <div class="env-chaos-actions" role="group" aria-label="Chaos stress tests">
            <button
              type="button"
              class="btn btn--small env-chaos-btn"
              aria-pressed={cacheOutage}
              onClick={() => setCacheOutage((v) => !v)}
            >
              {cacheOutage ? 'Cache outage ON' : 'Cache outage (0% hit)'}
            </button>
            <button
              type="button"
              class="btn btn--small env-chaos-btn"
              aria-pressed={flashSurge}
              onClick={() => setFlashSurge((v) => !v)}
            >
              {flashSurge ? '5× Surge ON' : '5× Flash surge'}
            </button>
          </div>
        </div>
      </form>

      {error ? <div class="errbox" role="alert">{error}</div> : null}
      {result && analysis ? (
        <>
          <div class="evidence env-kpis">
            <div class="env-kpi">
              <strong>{human(animAvg, 'rps')}</strong>
              <div class="env-kpi__head">
                <span>average</span>
                <InfoTip title="Average RPS" summary="Total daily requests spread evenly over 86,400 seconds (~10⁵ s)." formula="(DAU × actions/day) ÷ 86,400" />
              </div>
            </div>
            <div class="env-kpi">
              <strong>{human(animPeak, 'rps')}</strong>
              <div class="env-kpi__head">
                <span>peak</span>
                <InfoTip title="Peak RPS" summary="Busiest-hour load your servers must survive without queueing or shedding requests." formula="average RPS × peak factor" />
              </div>
            </div>
            <div class="env-kpi">
              <strong>{human(animStore, 'bytes')}</strong>
              <div class="env-kpi__head">
                <span>storage per year</span>
                <InfoTip title="Storage per year" summary="Raw write volume before replication (3×) and indexes (+20%)." formula="writes/day × payload KB × 365" />
              </div>
            </div>
            <div class="env-kpi">
              <strong>{human(animBw, 'bytes/s')}</strong>
              <div class="env-kpi__head">
                <span>bandwidth out, peak</span>
                <InfoTip title="Peak egress bandwidth" summary="Outbound bytes per second during peak reads. 10 Gbps NIC tops out near 1.25 GB/s." formula="read peak RPS × payload KB" />
              </div>
            </div>
          </div>

          <WebFlowCanvas
            result={result}
            analysis={analysis}
            cacheHitPct={effectiveCacheHit}
            cacheOutage={cacheOutage}
          />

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
  const [activePresetId, setActivePresetId] = useState<string | null>(null)
  const [kvPreset, setKvPreset] = useState<KvPreset>('70b')
  const [kvPrecision, setKvPrecision] = useState<KvPrecision>('fp16')
  const [gpuTarget, setGpuTarget] = useState<GpuTarget>('h100_80')

  const input = useMemo(() => ({
    ...Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v.trim() === '' ? NaN : Number(v)])),
    kvPreset,
    kvPrecision,
    gpuTarget,
  }) as AiEnvelopeInput, [raw, kvPreset, kvPrecision, gpuTarget])
  const error = validateAiEnvelope(input)
  const result = useMemo(() => (error ? null : estimateAi(input)), [input, error])

  const animCost = useAnimatedValue(result?.monthlyCostCachedUsd ?? 0)
  const animLat = useAnimatedValue(result?.totalLatencySec ?? 0)
  const animKv = useAnimatedValue(result?.kvBatchBytes ?? 0)
  const barPct = result ? Math.min(100, Math.max(0, result.contextUsedPct)) : 0

  const applyPreset = (id: string, p: AiEnvelopeInput) => {
    const { kvPreset: kp, kvPrecision: prec, gpuTarget: gt, ...rest } = p
    setActivePresetId(id)
    setKvPreset(kp)
    setKvPrecision(prec ?? 'fp16')
    setGpuTarget(gt ?? 'h100_80')
    setRaw(Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, String(v)])) as Record<Exclude<keyof AiEnvelopeInput, 'kvPreset' | 'kvPrecision' | 'gpuTarget'>, string>)
  }

  return (
    <div class="stack">
      <div class="row row--between" style="flex-wrap:wrap;gap:0.5rem">
        <p class="muted m0">Model token bills, prefix-cache savings, streaming latency, and GPU VRAM sizing with ready-to-run vLLM flags.</p>
        {result ? (
          <CopyBtn build={() => `AI Inference Estimate (${kvPreset.toUpperCase()} ${kvPrecision.toUpperCase()} on ${result.gpuLabel}): $${Math.round(result.monthlyCostCachedUsd).toLocaleString('en-US')}/mo (−${result.savingsPct.toFixed(0)}% cached) | Latency: ${result.totalLatencySec.toFixed(2)}s (TTFT ${Math.round(result.ttftMs)}ms) | KV batch: ${human(result.kvBatchBytes, 'bytes')} | Total VRAM w/ 10% overhead: ${human(result.totalVramBytes + result.runtimeOverheadBytes, 'bytes')} (${result.totalGpusNeeded}× ${result.gpuLabel})`} />
        ) : null}
      </div>

      <div class="env-presets" aria-label="AI workload presets">
        {AI_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            class="env-preset"
            aria-pressed={activePresetId === p.id}
            onClick={() => applyPreset(p.id, p.input)}
          >
            <strong>{p.label}</strong>
            <span>{p.note}</span>
          </button>
        ))}
      </div>

      <form class="card stack" onSubmit={(e) => e.preventDefault()}>
        <div class="field-row field-row--3">
          {AI_FIELDS.map(([k, label, hint, info]) => {
            const s = AI_SLIDERS[k]
            const num = Number(raw[k])
            const safeVal = s && Number.isFinite(num) ? Math.min(s.max, Math.max(s.min, num)) : (s?.min ?? 0)
            const inputId = `env-ai-${k}`
            return (
              <div key={k} class="env-field">
                <div class="env-field__head">
                  <label htmlFor={inputId}>{label}</label>
                  {info ? <InfoTip title={label} summary={info.summary} rule={info.rule} /> : null}
                </div>
                <input
                  id={inputId}
                  type="text"
                  inputMode="decimal"
                  value={raw[k]}
                  aria-describedby={`ai-${k}-hint`}
                  onInput={(e) => {
                    setActivePresetId(null)
                    setRaw((r) => ({ ...r, [k]: (e.target as HTMLInputElement).value }))
                  }}
                />
                <span id={`ai-${k}-hint`} class="small muted">{hint}</span>
                {s ? (
                  <input
                    type="range"
                    class="env-slider"
                    style={`--pct:${sliderPct(safeVal, s.min, s.max)}`}
                    aria-label={`${label} slider`}
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={safeVal}
                    onInput={(e) => {
                      setActivePresetId(null)
                      setRaw((r) => ({ ...r, [k]: (e.target as HTMLInputElement).value }))
                    }}
                  />
                ) : null}
              </div>
            )
          })}
        </div>
        <div class="field-row field-row--3">
          <div class="env-field">
            <div class="env-field__head">
              <label htmlFor="ai-model-preset">Self-hosted model preset</label>
              <InfoTip title="Model preset" summary="Sets layers (L), Grouped-Query Attention KV heads (kv), head dimension (d), and baseline FP16 parameter weight size." />
            </div>
            <select id="ai-model-preset" value={kvPreset} onChange={(e) => { setActivePresetId(null); setKvPreset((e.target as HTMLSelectElement).value as KvPreset) }}>
              {(Object.entries(KV_PRESETS) as [KvPreset, { label: string }][]).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}
            </select>
          </div>
          <div class="env-field">
            <div class="env-field__head">
              <label htmlFor="ai-quant">Weights &amp; KV quantization</label>
              <InfoTip title="Quantization" summary="Lowers precision from FP16 (2 B/value) to FP8 (1 B) or INT4 (0.5 B), dramatically shrinking both weights and per-token KV-cache." rule="FP8 KV cache is a common production default on H100s for 2× concurrency." />
            </div>
            <select id="ai-quant" value={kvPrecision} onChange={(e) => { setActivePresetId(null); setKvPrecision((e.target as HTMLSelectElement).value as KvPrecision) }}>
              {(Object.entries(KV_PRECISIONS) as [KvPrecision, { label: string }][]).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}
            </select>
          </div>
          <div class="env-field">
            <div class="env-field__head">
              <label htmlFor="ai-gpu">Target GPU</label>
              <InfoTip title="GPU hardware target" summary="Changes VRAM capacity per card (48 GB L40S, 80 GB H100/A100, or 141 GB H200) and recomputes tensor-parallel GPU count." />
            </div>
            <select id="ai-gpu" value={gpuTarget} onChange={(e) => setGpuTarget((e.target as HTMLSelectElement).value as GpuTarget)}>
              {(Object.entries(GPU_TARGETS) as [GpuTarget, { label: string }][]).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}
            </select>
          </div>
        </div>
      </form>

      {error ? <div class="errbox" role="alert">{error}</div> : null}
      {result ? (
        <>
          <div class="evidence env-kpis">
            <div class="env-kpi">
              <strong>${Math.round(animCost).toLocaleString('en-US')}</strong>
              <div class="env-kpi__head">
                <span>monthly cost (cached)</span>
                <InfoTip title="Monthly cost" summary="30-day API bill factoring in prefix-cache hit discount (0.1× input rate) plus full output token pricing." />
              </div>
            </div>
            <div class="env-kpi">
              <strong>{animLat.toFixed(1)} s</strong>
              <div class="env-kpi__head">
                <span>end-to-end latency</span>
                <InfoTip title="End-to-end latency" summary="Sum of Time To First Token (prefill) plus sequential output decoding time." />
              </div>
            </div>
            <div class="env-kpi">
              <strong>{human(animKv, 'bytes')}</strong>
              <div class="env-kpi__head">
                <span>concurrent KV-cache</span>
                <InfoTip title="Concurrent KV-cache" summary="Total attention Key/Value memory held simultaneously across all active requests." formula="2 × L × kv_heads × head_dim × seq × bytes × concurrent" />
              </div>
            </div>
            <div class="env-kpi">
              <strong>{result.contextUsedPct.toFixed(1)}%</strong>
              <div class="env-kpi__head">
                <span>context budget used</span>
                <InfoTip title="Context budget" summary="Fraction of the model's max token window consumed by one turn." rule="Past ~65%, watch for 'context rot' / lost-in-the-middle degradation." />
              </div>
            </div>
          </div>

          <AiVisualPanels result={result} concurrentReqs={input.concurrentReqs} kvPrecision={kvPrecision} avgInputTokens={input.avgInputTokens} avgOutputTokens={input.avgOutputTokens} />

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

function QueueTailLab() {
  const [input, setInput] = useState<QueueTailInput>(QUEUE_PRESETS[2].input)
  const [activePresetId, setActivePresetId] = useState<string | null>(QUEUE_PRESETS[2].id)
  const result = useMemo(() => estimateQueueTail(input), [input])
  const animMult = useAnimatedValue(result.multiplier)
  const animWait = useAnimatedValue(result.waitMs)
  const animSlow = useAnimatedValue(result.effectiveSlowPct)

  const update = (patch: Partial<QueueTailInput>) => {
    setActivePresetId(null)
    setInput((s) => ({ ...s, ...patch }))
  }

  return (
    <div class="stack">
      <div class="row row--between" style="flex-wrap:wrap;gap:0.5rem">
        <p class="muted m0">See why latency explodes past 80% utilization (Kingman&apos;s formula) and how p95 hedged requests crush fan-out tail latency.</p>
        <CopyBtn build={() => `Queue & Tail Estimate: ρ=${input.utilizationPct}%, τ=${input.serviceTimeMs}ms, c_s²=${input.serviceCvSq} → ${result.multiplier.toFixed(1)}× latency (${Math.round(result.waitMs)}ms wait) | Safe ρ (<2×): ${result.safeRhoFor2xPct}% | Fan-out N=${input.fanoutServers}, p=${input.slowServerPct}% → ${result.effectiveSlowPct.toFixed(2)}% slow (${input.hedged ? 'hedged' : 'unhedged'})`} />
      </div>

      <div class="env-presets" aria-label="Queue presets">
        {QUEUE_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            class="env-preset"
            aria-pressed={activePresetId === p.id}
            onClick={() => { setActivePresetId(p.id); setInput(p.input) }}
          >
            <strong>{p.label}</strong>
            <span>{p.note}</span>
          </button>
        ))}
      </div>

      <form class="card field-row field-row--3" onSubmit={(e) => e.preventDefault()}>
        <div class="env-field">
          <div class="env-field__head">
            <span class="small"><strong>Utilization (ρ):</strong> <span class="mono">{input.utilizationPct}%</span></span>
            <InfoTip title="Utilization (ρ)" summary="Fraction of server capacity currently busy (arrival rate ÷ service rate)." rule="Latency blows up sharply past 80% ρ." />
          </div>
          <input type="range" class="env-slider" style={`--pct:${sliderPct(input.utilizationPct, 10, 98)}`} aria-label="Server utilization" min={10} max={98} step={1} value={input.utilizationPct} onInput={(e) => update({ utilizationPct: Number((e.target as HTMLInputElement).value) })} />
        </div>
        <div class="env-field">
          <div class="env-field__head">
            <span class="small"><strong>Service time (τ):</strong> <span class="mono">{input.serviceTimeMs} ms</span></span>
            <InfoTip title="Service time (τ)" summary="Mean time required to execute one request when there is no queue ahead of it." />
          </div>
          <input type="range" class="env-slider" style={`--pct:${sliderPct(input.serviceTimeMs, 5, 250)}`} aria-label="Service time ms" min={5} max={250} step={5} value={input.serviceTimeMs} onInput={(e) => update({ serviceTimeMs: Number((e.target as HTMLInputElement).value) })} />
        </div>
        <div class="env-field">
          <div class="env-field__head">
            <span class="small"><strong>Variance (c_s²):</strong> <span class="mono">{input.serviceCvSq.toFixed(1)}</span></span>
            <InfoTip title="Service variance (c_s²)" summary="Squared coefficient of variation of service time. 0 = constant work, 1 = exponential, >1 = heavy tail / GC pauses." rule="High variance pushes the latency cliff left — even 60% ρ hurts!" />
          </div>
          <input type="range" class="env-slider" style={`--pct:${sliderPct(input.serviceCvSq, 0, 4)}`} aria-label="Service variance" min={0} max={4} step={0.1} value={input.serviceCvSq} onInput={(e) => update({ serviceCvSq: Number((e.target as HTMLInputElement).value) })} />
        </div>
        <div class="env-field">
          <div class="env-field__head">
            <span class="small"><strong>Fan-out servers:</strong> <span class="mono">{input.fanoutServers}</span></span>
            <InfoTip title="Fan-out servers (N)" summary="Number of downstream shards or services queried in parallel for one user request." />
          </div>
          <input type="range" class="env-slider" style={`--pct:${sliderPct(input.fanoutServers, 1, 200)}`} aria-label="Fan-out servers" min={1} max={200} step={1} value={input.fanoutServers} onInput={(e) => update({ fanoutServers: Number((e.target as HTMLInputElement).value) })} />
        </div>
        <div class="env-field">
          <div class="env-field__head">
            <span class="small"><strong>Slow server rate:</strong> <span class="mono">{input.slowServerPct.toFixed(1)}%</span></span>
            <InfoTip title="Slow server rate (p)" summary="Probability any single backend replica hits a slow tail event (GC, lock, noisy neighbor)." />
          </div>
          <input type="range" class="env-slider" style={`--pct:${sliderPct(input.slowServerPct, 0.2, 10)}`} aria-label="Slow server rate" min={0.2} max={10} step={0.2} value={input.slowServerPct} onInput={(e) => update({ slowServerPct: Number((e.target as HTMLInputElement).value) })} />
        </div>
        <div class="env-field" style="justify-content:center">
          <div class="env-field__head">
            <label class="row" style="gap:0.45rem;cursor:pointer">
              <input type="checkbox" checked={input.hedged} onChange={(e) => update({ hedged: (e.target as HTMLInputElement).checked })} />
              <span class="small"><strong>Hedge at p95</strong> (+5% load)</span>
            </label>
            <InfoTip title="Hedged requests" summary="If the first call hasn't answered by p95 latency, fire a duplicate to a replica and take whichever finishes first." rule="Only use for idempotent reads; adds ~5% load for massive p99 savings." />
          </div>
        </div>
      </form>

      <div class="evidence env-kpis">
        <div class="env-kpi">
          <strong>{animMult.toFixed(1)}×</strong>
          <div class="env-kpi__head">
            <span>latency multiplier</span>
            <InfoTip title="Latency multiplier" summary="Total response time (queue wait + service) divided by baseline uncontended service time." />
          </div>
        </div>
        <div class="env-kpi">
          <strong>{Math.round(animWait)} ms</strong>
          <div class="env-kpi__head">
            <span>queue wait time</span>
            <InfoTip title="Queue wait time" summary="Time requests spend sitting in the queue before a worker even starts processing them." />
          </div>
        </div>
        <div class="env-kpi">
          <strong>{animSlow.toFixed(animSlow < 1 ? 2 : 1)}%</strong>
          <div class="env-kpi__head">
            <span>slow user requests</span>
            <InfoTip title="Slow user requests" summary="Chance a fan-out request hits at least one straggler (squared down when hedged)." />
          </div>
        </div>
        <div class="env-kpi">
          <strong>+{result.extraLoadPct}%</strong>
          <div class="env-kpi__head">
            <span>extra hedge load</span>
            <InfoTip title="Extra hedge load" summary="Approximate backend traffic added by firing p95 backup requests." />
          </div>
        </div>
      </div>

      <QueueVisualPanels
        result={result}
        utilizationPct={input.utilizationPct}
        fanoutServers={input.fanoutServers}
        slowServerPct={input.slowServerPct}
        hedged={input.hedged}
        onPickRho={(rhoPct) => update({ utilizationPct: rhoPct })}
      />
    </div>
  )
}

function StorageRingLab() {
  const [input, setInput] = useState<StorageRingInput>(STORAGE_PRESETS[3].input)
  const [activePresetId, setActivePresetId] = useState<string | null>(STORAGE_PRESETS[3].id)
  const [previewAdd, setPreviewAdd] = useState(true)
  const result = useMemo(() => estimateStorageRing(input), [input])
  const animMig = useAnimatedValue(result.migrationPct)
  const animBloom = useAnimatedValue(result.bloomBytes)

  const update = (patch: Partial<StorageRingInput>) => {
    setActivePresetId(null)
    setInput((s) => ({ ...s, ...patch }))
  }

  return (
    <div class="stack">
      <div class="row row--between" style="flex-wrap:wrap;gap:0.5rem">
        <p class="muted m0">Inspect consistent-hash key migration, interactive Bloom filter probing, and B-Tree vs LSM disk-read depth.</p>
        <CopyBtn build={() => `Storage & Ring Estimate: N=${input.nodes}, vnodes=${input.vnodes} → ${result.migrationPct.toFixed(1)}% keys move (+1 node), ±${result.sigmaPct.toFixed(1)}% skew | Bloom: ${human(result.bloomBytes, 'bytes')} (${result.bloomHashes} hashes, ${input.bloomFpPct}% FP) | B-Tree ${result.btreeHeight} levels vs LSM ${result.lsmLevels} levels`} />
      </div>

      <div class="env-presets" aria-label="Storage presets">
        {STORAGE_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            class="env-preset"
            aria-pressed={activePresetId === p.id}
            onClick={() => { setActivePresetId(p.id); setInput(p.input) }}
          >
            <strong>{p.label}</strong>
            <span>{p.note}</span>
          </button>
        ))}
      </div>

      <form class="card field-row field-row--3" onSubmit={(e) => e.preventDefault()}>
        <div class="env-field">
          <div class="env-field__head">
            <span class="small"><strong>Nodes (N):</strong> <span class="mono">{input.nodes}</span></span>
            <InfoTip title="Cluster nodes (N)" summary="Number of physical shards holding slices of the consistent hash ring." />
          </div>
          <input type="range" class="env-slider" style={`--pct:${sliderPct(input.nodes, 2, 12)}`} aria-label="Cluster nodes" min={2} max={12} step={1} value={input.nodes} onInput={(e) => update({ nodes: Number((e.target as HTMLInputElement).value) })} />
        </div>
        <div class="env-field">
          <div class="env-field__head">
            <span class="small"><strong>Virtual nodes / server:</strong> <span class="mono">{input.vnodes}</span></span>
            <InfoTip title="Virtual nodes" summary="Multiple positions per server scattered around the ring to smooth out random shard imbalance." rule="Standard deviation drops as 1 / √vnodes (100–200 vnodes keeps skew small)." />
          </div>
          <input type="range" class="env-slider" style={`--pct:${sliderPct(input.vnodes, 4, 400)}`} aria-label="Virtual nodes per server" min={4} max={400} step={4} value={input.vnodes} onInput={(e) => update({ vnodes: Number((e.target as HTMLInputElement).value) })} />
        </div>
        <div class="env-field">
          <div class="env-field__head">
            <span class="small"><strong>Bloom items:</strong> <span class="mono">{human(input.bloomItems, 'count')}</span></span>
            <InfoTip title="Bloom items" summary="Total unique keys indexed inside the Bloom filter bitset." />
          </div>
          <input type="range" class="env-slider" style={`--pct:${sliderPct(input.bloomItems, 100_000, 50_000_000)}`} aria-label="Bloom filter items" min={100_000} max={50_000_000} step={100_000} value={input.bloomItems} onInput={(e) => update({ bloomItems: Number((e.target as HTMLInputElement).value) })} />
        </div>
        <div class="env-field">
          <div class="env-field__head">
            <span class="small"><strong>Bloom FP rate:</strong> <span class="mono">{input.bloomFpPct.toFixed(2)}%</span></span>
            <InfoTip title="False-positive rate" summary="Acceptable chance a Bloom filter mistakenly says 'maybe present' for a missing key." rule="1% FP costs ~9.6 bits/item; 0.1% FP costs ~14.4 bits/item." />
          </div>
          <input type="range" class="env-slider" style={`--pct:${sliderPct(input.bloomFpPct, 0.05, 10)}`} aria-label="Bloom false positive rate" min={0.05} max={10} step={0.05} value={input.bloomFpPct} onInput={(e) => update({ bloomFpPct: Number((e.target as HTMLInputElement).value) })} />
        </div>
        <div class="env-field">
          <div class="env-field__head">
            <span class="small"><strong>B-Tree rows:</strong> <span class="mono">{human(input.totalRows, 'count')}</span></span>
            <InfoTip title="B-Tree row count" summary="Number of indexed records assuming ~500 fan-out per internal page." rule="Even 10 billion rows only need ~4 B-Tree levels." />
          </div>
          <input type="range" class="env-slider" style={`--pct:${sliderPct(input.totalRows, 1_000_000, 10_000_000_000)}`} aria-label="B-Tree total rows" min={1_000_000} max={10_000_000_000} step={10_000_000} value={input.totalRows} onInput={(e) => update({ totalRows: Number((e.target as HTMLInputElement).value) })} />
        </div>
        <div class="env-field">
          <div class="env-field__head">
            <span class="small"><strong>LSM data size:</strong> <span class="mono">{input.lsmDataGB} GB</span></span>
            <InfoTip title="LSM dataset size" summary="Total SSTable size assuming 64 MB L0 memtable flush and 10× size ratio per level." />
          </div>
          <input type="range" class="env-slider" style={`--pct:${sliderPct(input.lsmDataGB, 10, 10_000)}`} aria-label="LSM data size GB" min={10} max={10_000} step={10} value={input.lsmDataGB} onInput={(e) => update({ lsmDataGB: Number((e.target as HTMLInputElement).value) })} />
        </div>
      </form>

      <div class="evidence env-kpis">
        <div class="env-kpi">
          <strong>{animMig.toFixed(1)}%</strong>
          <div class="env-kpi__head">
            <span>keys move on +1 node</span>
            <InfoTip title="Key migration" summary="Ideal fraction of data moved when scaling from N to N+1 nodes with consistent hashing." formula="1 ÷ (N + 1)" />
          </div>
        </div>
        <div class="env-kpi">
          <strong>±{result.sigmaPct.toFixed(1)}%</strong>
          <div class="env-kpi__head">
            <span>vnode load spread</span>
            <InfoTip title="Load spread (σ)" summary="Expected standard deviation in key count per node across the ring." formula="1 ÷ √vnodes" />
          </div>
        </div>
        <div class="env-kpi">
          <strong>{human(animBloom, 'bytes')}</strong>
          <div class="env-kpi__head">
            <span>Bloom RAM ({result.bloomHashes} hashes)</span>
            <InfoTip title="Bloom RAM" summary="Memory required in RAM to hold the entire bitset at your target false-positive rate." />
          </div>
        </div>
        <div class="env-kpi">
          <strong>{result.btreeHeight} vs {result.lsmLevels}</strong>
          <div class="env-kpi__head">
            <span>B-Tree vs LSM levels</span>
            <InfoTip title="Read depth comparison" summary="Internal tree levels for B-Tree vs SSTable levels for LSM-Tree." />
          </div>
        </div>
      </div>

      <StorageRingVisuals result={result} nodes={input.nodes} vnodes={input.vnodes} previewAdd={previewAdd} onTogglePreview={() => setPreviewAdd((v) => !v)} />
    </div>
  )
}

export function EnvelopeTool() {
  const { query } = useLocation()
  const initialTab = (): Tab => {
    if (query.tab === 'ai') return 'ai'
    if (query.tab === 'queue') return 'queue'
    if (query.tab === 'storage') return 'storage'
    return 'classic'
  }
  const [tab, setTab] = useState<Tab>(initialTab)
  useEffect(() => {
    if (query.tab === 'ai') setTab('ai')
    else if (query.tab === 'queue') setTab('queue')
    else if (query.tab === 'storage') setTab('storage')
    else if (query.tab === 'classic' || query.tab === 'web') setTab('classic')
  }, [query.tab])

  return (
    <div class="stack">
      <div class="tabs" role="tablist" aria-label="Estimator mode" style="flex-wrap:wrap">
        <button type="button" role="tab" aria-selected={tab === 'classic'} onClick={() => setTab('classic')}>Classic Web Scale</button>
        <button type="button" role="tab" aria-selected={tab === 'ai'} onClick={() => setTab('ai')}>AI &amp; Inference Lab</button>
        <button type="button" role="tab" aria-selected={tab === 'queue'} onClick={() => setTab('queue')}>Queue &amp; Tail Lab</button>
        <button type="button" role="tab" aria-selected={tab === 'storage'} onClick={() => setTab('storage')}>Storage &amp; Ring Lab</button>
      </div>
      <div role="tabpanel" class="guided-step-anim" key={tab}>
        {tab === 'classic' ? <WebScaleLab /> : tab === 'ai' ? <AiInferenceLab /> : tab === 'queue' ? <QueueTailLab /> : <StorageRingLab />}
      </div>
    </div>
  )
}
