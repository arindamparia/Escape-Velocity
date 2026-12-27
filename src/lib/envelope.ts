// Back-of-envelope estimator. Every number it shows comes with its working, like a derivation.
// Conventions: 1 day = 86,400 s; 1 KB = 1,000 bytes (powers of ten, as in an interview).

export interface EnvelopeInput {
  dailyUsers: number
  actionsPerUserPerDay: number
  /** reads for every one write (100 means 100 reads : 1 write) */
  readsPerWrite: number
  payloadKB: number
  retentionYears: number
  /** peak traffic as a multiple of the average */
  peakFactor: number
}

export interface Step { label: string; working: string; value: number; unit: 'count' | 'rps' | 'bytes' | 'bytes/s' }

export interface EnvelopeResult {
  steps: Step[]
  avgRps: number
  peakRps: number
  storagePerYearBytes: number
  storageRetainedBytes: number
  bandwidthOutAvgBytesPerSec: number
  bandwidthOutPeakBytesPerSec: number
}

const SECONDS_PER_DAY = 86_400

export function validateEnvelope(i: EnvelopeInput): string | null {
  const fields: [keyof EnvelopeInput, string][] = [
    ['dailyUsers', 'Daily users'], ['actionsPerUserPerDay', 'Actions per user per day'], ['readsPerWrite', 'Reads per write'],
    ['payloadKB', 'Payload size'], ['retentionYears', 'Retention'], ['peakFactor', 'Peak factor'],
  ]
  for (const [k, name] of fields) if (!Number.isFinite(i[k]) || i[k] < 0) return `${name} must be a number, zero or more`
  if (i.readsPerWrite < 0) return 'Reads per write cannot be negative'
  if (i.peakFactor < 1) return 'Peak factor is at least 1'
  return null
}

export function estimate(i: EnvelopeInput): EnvelopeResult {
  const requestsPerDay = i.dailyUsers * i.actionsPerUserPerDay
  const avgRps = requestsPerDay / SECONDS_PER_DAY
  const peakRps = avgRps * i.peakFactor
  const writeShare = 1 / (i.readsPerWrite + 1)
  const writesPerDay = requestsPerDay * writeShare
  const readsPerDay = requestsPerDay - writesPerDay
  const readRps = readsPerDay / SECONDS_PER_DAY
  const writeRps = writesPerDay / SECONDS_PER_DAY
  const payloadBytes = i.payloadKB * 1000
  const storagePerDay = writesPerDay * payloadBytes
  const storagePerYear = storagePerDay * 365
  const retained = storagePerYear * i.retentionYears
  const bwAvg = readRps * payloadBytes
  const bwPeak = bwAvg * i.peakFactor

  const steps: Step[] = [
    { label: 'Requests per day', working: `${i.dailyUsers} users × ${i.actionsPerUserPerDay} actions`, value: requestsPerDay, unit: 'count' },
    { label: 'Average requests per second', working: `requests per day ÷ 86,400 s`, value: avgRps, unit: 'rps' },
    { label: 'Peak requests per second', working: `average × ${i.peakFactor} (peak factor)`, value: peakRps, unit: 'rps' },
    { label: 'Writes per day', working: `requests ÷ (${i.readsPerWrite} reads per write + 1)`, value: writesPerDay, unit: 'count' },
    { label: 'Average read rate', working: `(requests − writes) ÷ 86,400 s`, value: readRps, unit: 'rps' },
    { label: 'Average write rate', working: `writes per day ÷ 86,400 s`, value: writeRps, unit: 'rps' },
    { label: 'Storage per year', working: `writes per day × ${i.payloadKB} KB × 365 days`, value: storagePerYear, unit: 'bytes' },
    { label: `Storage kept for ${i.retentionYears} year${i.retentionYears === 1 ? '' : 's'}`, working: `storage per year × ${i.retentionYears} years (before replication)`, value: retained, unit: 'bytes' },
    { label: 'Bandwidth out, average', working: `read rate × ${i.payloadKB} KB`, value: bwAvg, unit: 'bytes/s' },
    { label: 'Bandwidth out, peak', working: `average × ${i.peakFactor}`, value: bwPeak, unit: 'bytes/s' },
  ]
  return { steps, avgRps, peakRps, storagePerYearBytes: storagePerYear, storageRetainedBytes: retained, bandwidthOutAvgBytesPerSec: bwAvg, bandwidthOutPeakBytesPerSec: bwPeak }
}

function scaled(n: number, units: string[], base: number, digits = 3): string {
  if (n === 0) return `0 ${units[0]}`
  let v = n
  let u = 0
  while (Math.abs(v) >= base && u < units.length - 1) { v /= base; u++ }
  const text = v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(digits - 1)
  return `${text.replace(/\.?0+$/, (m) => (m.includes('.') ? '' : m))} ${units[u]}`
}

export function human(n: number, unit: Step['unit']): string {
  switch (unit) {
    case 'count': return scaled(n, ['', 'thousand', 'million', 'billion', 'trillion'], 1000).trim()
    case 'rps': return `${scaled(n, ['', 'K', 'M', 'B'], 1000).trim()} req/s`.trim()
    case 'bytes': return scaled(n, ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'], 1000)
    case 'bytes/s': return `${scaled(n, ['B', 'KB', 'MB', 'GB', 'TB'], 1000)}/s`
  }
}

// ---------------------------------------------------------------- AI & Inference Lab estimator

export type KvPreset = '8b' | '70b' | '405b'

export const KV_PRESETS: Record<KvPreset, { label: string; layers: number; kvHeads: number; headDim: number }> = {
  '8b': { label: '8B GQA (L=32, kv=8, d=128)', layers: 32, kvHeads: 8, headDim: 128 },
  '70b': { label: '70B GQA (L=80, kv=8, d=128)', layers: 80, kvHeads: 8, headDim: 128 },
  '405b': { label: '405B GQA (L=126, kv=8, d=128)', layers: 126, kvHeads: 8, headDim: 128 },
}

export interface AiEnvelopeInput {
  dailyRequests: number
  avgInputTokens: number
  avgOutputTokens: number
  cacheHitPct: number
  inputPricePerM: number
  outputPricePerM: number
  contextWindowTokens: number
  concurrentReqs: number
  kvPreset: KvPreset
  decodeTokPerSec: number
}

export interface AiStep { label: string; working: string; display: string }

export interface AiEnvelopeResult {
  steps: AiStep[]
  dailyCostUncachedUsd: number
  dailyCostCachedUsd: number
  monthlyCostCachedUsd: number
  savingsPct: number
  ttftMs: number
  decodeSec: number
  totalLatencySec: number
  kvPerReqBytes: number
  kvBatchBytes: number
  gpus80GbForKv: number
  contextUsedPct: number
}

export function validateAiEnvelope(i: AiEnvelopeInput): string | null {
  const fields: [keyof AiEnvelopeInput, string][] = [
    ['dailyRequests', 'Daily requests'], ['avgInputTokens', 'Average input tokens'], ['avgOutputTokens', 'Average output tokens'],
    ['cacheHitPct', 'Prompt-cache hit rate'], ['inputPricePerM', 'Input price per 1M tokens'], ['outputPricePerM', 'Output price per 1M tokens'],
    ['contextWindowTokens', 'Context window'], ['concurrentReqs', 'Concurrent requests'], ['decodeTokPerSec', 'Decode speed'],
  ]
  for (const [k, name] of fields) {
    const v = i[k] as number
    if (!Number.isFinite(v) || v < 0) return `${name} must be a number, zero or more`
  }
  if (i.cacheHitPct > 100) return 'Prompt-cache hit rate must be between 0 and 100%'
  if (i.contextWindowTokens <= 0) return 'Context window must be greater than zero'
  if (i.decodeTokPerSec <= 0) return 'Decode speed must be greater than zero'
  if (!(i.kvPreset in KV_PRESETS)) return 'Unknown model preset'
  return null
}

function usd(n: number): string {
  if (n === 0) return '$0'
  if (n < 0.01) return `$${n.toFixed(4)}`
  if (n < 100) return `$${n.toFixed(2)}`
  return `$${Math.round(n).toLocaleString('en-US')}`
}

export function estimateAi(i: AiEnvelopeInput): AiEnvelopeResult {
  const totalInputM = (i.dailyRequests * i.avgInputTokens) / 1e6
  const totalOutputM = (i.dailyRequests * i.avgOutputTokens) / 1e6
  const cacheRate = i.cacheHitPct / 100
  const cacheFactor = 1 - cacheRate + cacheRate * 0.1 // 90% discount on cached prefix tokens

  const dailyInputUncached = totalInputM * i.inputPricePerM
  const dailyInputCached = dailyInputUncached * cacheFactor
  const dailyOutput = totalOutputM * i.outputPricePerM
  const dailyCostUncachedUsd = dailyInputUncached + dailyOutput
  const dailyCostCachedUsd = dailyInputCached + dailyOutput
  const monthlyCostCachedUsd = dailyCostCachedUsd * 30
  const savingsPct = dailyCostUncachedUsd > 0 ? ((dailyCostUncachedUsd - dailyCostCachedUsd) / dailyCostUncachedUsd) * 100 : 0

  const seqTokens = i.avgInputTokens + i.avgOutputTokens
  const contextUsedPct = (seqTokens / i.contextWindowTokens) * 100

  const ttftMs = 120 + i.avgInputTokens * 0.04
  const decodeSec = i.avgOutputTokens / i.decodeTokPerSec
  const totalLatencySec = ttftMs / 1000 + decodeSec

  const p = KV_PRESETS[i.kvPreset]
  const kvPerReqBytes = 2 * p.layers * p.kvHeads * p.headDim * seqTokens * 2 // K+V, FP16 (2 bytes)
  const kvBatchBytes = kvPerReqBytes * i.concurrentReqs
  const gpus80GbForKv = kvBatchBytes === 0 ? 0 : Math.ceil(kvBatchBytes / (80e9 * 0.6)) // 60% VRAM budget left for KV after weights

  const steps: AiStep[] = [
    { label: 'Input tokens / day', working: `${i.dailyRequests.toLocaleString('en-US')} req × ${i.avgInputTokens.toLocaleString('en-US')} tok`, display: `${totalInputM.toFixed(2)} M` },
    { label: 'Output tokens / day', working: `${i.dailyRequests.toLocaleString('en-US')} req × ${i.avgOutputTokens.toLocaleString('en-US')} tok`, display: `${totalOutputM.toFixed(2)} M` },
    { label: 'Daily cost (no cache)', working: `(${totalInputM.toFixed(1)}M × $${i.inputPricePerM}) + (${totalOutputM.toFixed(1)}M × $${i.outputPricePerM})`, display: usd(dailyCostUncachedUsd) },
    { label: 'Daily cost (prefix cache)', working: `${i.cacheHitPct}% hit at 0.1× input price + output`, display: `${usd(dailyCostCachedUsd)} (−${savingsPct.toFixed(0)}%)` },
    { label: 'Monthly cost (30 days)', working: `daily cached cost × 30`, display: usd(monthlyCostCachedUsd) },
    { label: 'Context window used', working: `(${i.avgInputTokens.toLocaleString('en-US')} + ${i.avgOutputTokens.toLocaleString('en-US')}) ÷ ${i.contextWindowTokens.toLocaleString('en-US')}`, display: `${contextUsedPct.toFixed(1)}%` },
    { label: 'Estimated TTFT (prefill)', working: `120 ms overhead + 0.04 ms × ${i.avgInputTokens} input tok`, display: `${Math.round(ttftMs)} ms` },
    { label: 'Decode duration', working: `${i.avgOutputTokens} output tok ÷ ${i.decodeTokPerSec} tok/s`, display: `${decodeSec.toFixed(2)} s` },
    { label: 'KV-cache per request (FP16)', working: `2 × ${p.layers}L × ${p.kvHeads}kv × ${p.headDim}d × ${seqTokens.toLocaleString('en-US')} × 2 B`, display: human(kvPerReqBytes, 'bytes') },
    { label: `KV-cache for ${i.concurrentReqs} concurrent`, working: `per-request KV × ${i.concurrentReqs} active`, display: human(kvBatchBytes, 'bytes') },
    { label: '80 GB GPUs needed for KV', working: `KV batch ÷ (48 GB usable KV per H100/A100)`, display: `${gpus80GbForKv} GPU${gpus80GbForKv === 1 ? '' : 's'}` },
  ]
  return {
    steps, dailyCostUncachedUsd, dailyCostCachedUsd, monthlyCostCachedUsd, savingsPct,
    ttftMs, decodeSec, totalLatencySec, kvPerReqBytes, kvBatchBytes, gpus80GbForKv, contextUsedPct,
  }
}
