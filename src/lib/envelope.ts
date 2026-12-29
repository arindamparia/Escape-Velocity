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

// ---------------------------------------------------------------- Web Scale Bottleneck & Infrastructure Analyzer

export type HealthState = 'ok' | 'warn' | 'hot'

export interface WebPreset {
  id: string
  label: string
  note: string
  input: EnvelopeInput
}

export const WEB_PRESETS: WebPreset[] = [
  { id: 'bitly', label: 'Bitly', note: '100:1 read-heavy redirects', input: { dailyUsers: 20_000_000, actionsPerUserPerDay: 5, readsPerWrite: 100, payloadKB: 0.5, retentionYears: 5, peakFactor: 3 } },
  { id: 'whatsapp', label: 'WhatsApp', note: 'Write-heavy messaging', input: { dailyUsers: 50_000_000, actionsPerUserPerDay: 40, readsPerWrite: 2, payloadKB: 0.4, retentionYears: 3, peakFactor: 4 } },
  { id: 'upi', label: 'Razorpay / UPI', note: 'Transactional payment ledger', input: { dailyUsers: 15_000_000, actionsPerUserPerDay: 8, readsPerWrite: 4, payloadKB: 2, retentionYears: 7, peakFactor: 5 } },
  { id: 'instagram', label: 'Instagram Feed', note: 'Media-rich fan-out', input: { dailyUsers: 10_000_000, actionsPerUserPerDay: 15, readsPerWrite: 25, payloadKB: 120, retentionYears: 3, peakFactor: 3 } },
  { id: 'flash', label: 'Flash Sale Spike', note: 'Extreme contention burst', input: { dailyUsers: 2_000_000, actionsPerUserPerDay: 12, readsPerWrite: 10, payloadKB: 2, retentionYears: 2, peakFactor: 20 } },
]

export interface BottleneckAnalysis {
  readAvgRps: number
  readPeakRps: number
  writeAvgRps: number
  writePeakRps: number
  cacheHitRate: number
  cachePeakRps: number
  dbReadPeakRps: number
  appServers: number
  dbWriteLoadPct: number
  dbReadLoadPct: number
  cacheLoadPct: number
  nicLoadPct: number
  replicatedBytes: number
  indexedTotalBytes: number
  nvmeNodes4TB: number
  appHealth: HealthState
  cacheHealth: HealthState
  dbWriteHealth: HealthState
  dbReadHealth: HealthState
  nicHealth: HealthState
  storageHealth: HealthState
  firstBottleneck: { component: 'DB Writes' | 'DB Reads' | 'Network NIC' | 'Cache' | 'Storage' | 'None'; headline: string; advice: string; severity: HealthState }
}

const healthOf = (pct: number): HealthState => (pct >= 100 ? 'hot' : pct >= 60 ? 'warn' : 'ok')

export function analyzeWebBottlenecks(i: EnvelopeInput, r: EnvelopeResult, cacheHitRate = 0.8): BottleneckAnalysis {
  const clampedHit = Math.min(0.99, Math.max(0, cacheHitRate))
  const writeShare = 1 / (i.readsPerWrite + 1)
  const writeAvgRps = r.avgRps * writeShare
  const readAvgRps = r.avgRps - writeAvgRps
  const writePeakRps = writeAvgRps * i.peakFactor
  const readPeakRps = readAvgRps * i.peakFactor
  const cachePeakRps = readPeakRps * clampedHit
  const dbReadPeakRps = readPeakRps * (1 - clampedHit)

  const appServers = Math.max(1, Math.ceil(r.peakRps / 2_000))
  const dbWriteLoadPct = (writePeakRps / 5_000) * 100
  const dbReadLoadPct = (dbReadPeakRps / 15_000) * 100
  const cacheLoadPct = (cachePeakRps / 100_000) * 100
  const nicLoadPct = (r.bandwidthOutPeakBytesPerSec / 1.25e9) * 100
  const replicatedBytes = r.storageRetainedBytes * 3
  const indexedTotalBytes = replicatedBytes * 1.2
  const nvmeNodes4TB = Math.max(1, Math.ceil(indexedTotalBytes / 4e12))
  const storageLoadPct = (indexedTotalBytes / 4e12) * 100

  const appHealth: HealthState = appServers > 20 ? 'warn' : 'ok'
  const cacheHealth = healthOf(cacheLoadPct)
  const dbWriteHealth = healthOf(dbWriteLoadPct)
  const dbReadHealth = healthOf(dbReadLoadPct)
  const nicHealth = healthOf(nicLoadPct)
  const storageHealth = storageLoadPct >= 100 ? 'hot' : storageLoadPct >= 60 ? 'warn' : 'ok'

  const candidates: { component: BottleneckAnalysis['firstBottleneck']['component']; pct: number; headline: string; advice: string }[] = [
    { component: 'DB Writes', pct: dbWriteLoadPct, headline: `Single primary writes saturate at ${dbWriteLoadPct.toFixed(0)}%`, advice: 'Shard by tenant/entity key, batch async writes via Kafka, or move append-heavy events to an LSM store.' },
    { component: 'DB Reads', pct: dbReadLoadPct, headline: `DB cache-miss reads hit ${dbReadLoadPct.toFixed(0)}% of one Postgres node`, advice: 'Raise cache hit rate, add read replicas (watch read-your-writes lag), or add covering indexes.' },
    { component: 'Network NIC', pct: nicLoadPct, headline: `Peak egress fills ${nicLoadPct.toFixed(0)}% of a 10 Gbps NIC`, advice: 'Terminate reads at a CDN / edge cache, enable compression (Brotli/zstd), and serve blobs via presigned URLs.' },
    { component: 'Cache', pct: cacheLoadPct, headline: `Cache hits ${cacheLoadPct.toFixed(0)}% of one Redis shard (100k ops/s)`, advice: 'Shard Redis Cluster across keys, add an L1 in-process cache for hot keys, and use XFetch to prevent stampedes.' },
    { component: 'Storage', pct: storageLoadPct, headline: `Retained data + 3× replicas need ${nvmeNodes4TB} × 4 TB nodes`, advice: 'Tier cold rows to object storage (S3), partition by time, and compress historical records.' },
  ]
  // Prefer immediate throughput saturation (writes/reads/NIC/cache >= 100%) before multi-year storage growth.
  const saturatedLive = candidates.slice(0, 4).filter((c) => c.pct >= 100).sort((a, b) => b.pct - a.pct)
  const worst = saturatedLive[0] ?? candidates.reduce((a, b) => (b.pct > a.pct ? b : a), candidates[0])
  const firstBottleneck: BottleneckAnalysis['firstBottleneck'] = worst.pct >= 60
    ? { component: worst.component, headline: worst.headline, advice: worst.advice, severity: healthOf(worst.pct) }
    : { component: 'None', headline: 'Fits comfortably on one well-tuned box + replica', advice: 'Avoid premature microservices or sharding — keep it simple with Postgres + Redis until real metrics cross 60%.', severity: 'ok' }

  return {
    readAvgRps, readPeakRps, writeAvgRps, writePeakRps,
    cacheHitRate: clampedHit, cachePeakRps, dbReadPeakRps,
    appServers, dbWriteLoadPct, dbReadLoadPct, cacheLoadPct, nicLoadPct,
    replicatedBytes, indexedTotalBytes, nvmeNodes4TB,
    appHealth, cacheHealth, dbWriteHealth, dbReadHealth, nicHealth, storageHealth,
    firstBottleneck,
  }
}

export interface WebCloudCost {
  computeUsd: number
  dbStorageUsd: number
  cacheUsd: number
  egressGbPerMonth: number
  egressOriginUsd: number
  egressCdnUsd: number
  totalMonthlyUsd: number
  optimizedMonthlyUsd: number
  dominantCategory: 'Compute' | 'DB & Storage' | 'Redis Cache' | 'Internet Egress'
  cutLever: string
}

/** Order-of-magnitude AWS-style monthly infrastructure estimate for FinOps interview follow-ups. */
export function estimateWebCloudCost(r: EnvelopeResult, a: BottleneckAnalysis): WebCloudCost {
  const computeUsd = a.appServers * 75
  const readReplicas = a.dbReadLoadPct > 80 ? Math.ceil(a.dbReadLoadPct / 80) : 0
  const dbStorageUsd = Math.max(1, a.nvmeNodes4TB) * 380 + readReplicas * 240
  const cacheUsd = a.cachePeakRps > 0 ? Math.max(1, Math.ceil(a.cacheLoadPct / 80)) * 180 : 0
  const egressGbPerMonth = (r.bandwidthOutAvgBytesPerSec * 2_592_000) / 1e9
  const egressOriginUsd = egressGbPerMonth * 0.08
  const egressCdnUsd = egressGbPerMonth * 0.02
  const totalMonthlyUsd = computeUsd + dbStorageUsd + cacheUsd + egressOriginUsd
  const optimizedMonthlyUsd = computeUsd * 0.7 + dbStorageUsd * 0.65 + cacheUsd + egressCdnUsd

  const buckets: { name: WebCloudCost['dominantCategory']; usd: number; lever: string }[] = [
    { name: 'Internet Egress', usd: egressOriginUsd, lever: 'Serve hot reads & media through a CDN / zero-egress object store and enable Brotli compression to cut egress 3–4×.' },
    { name: 'DB & Storage', usd: dbStorageUsd, lever: 'Tier cold historical rows to S3/object storage, compress JSONB payloads, and add read replicas only where cache misses stay high.' },
    { name: 'Compute', usd: computeUsd, lever: 'Right-size stateless workers, autoscale off-peak, and move burst jobs onto spot instances.' },
    { name: 'Redis Cache', usd: cacheUsd, lever: 'Compress hot cached payloads and add a small L1 in-process cache to keep Redis shard count flat.' },
  ]
  const top = buckets.reduce((best, cur) => (cur.usd > best.usd ? cur : best), buckets[0])
  return {
    computeUsd, dbStorageUsd, cacheUsd, egressGbPerMonth, egressOriginUsd, egressCdnUsd,
    totalMonthlyUsd, optimizedMonthlyUsd,
    dominantCategory: top.name,
    cutLever: top.lever,
  }
}

// ---------------------------------------------------------------- AI & Inference Lab estimator

export type KvPreset = '8b' | '70b' | '405b'
export type KvPrecision = 'fp16' | 'fp8' | 'int4'
export type GpuTarget = 'l40s_48' | 'h100_80' | 'h200_141'

export const GPU_TARGETS: Record<GpuTarget, { label: string; short: string; vramBytes: number; ridgeBatch: number }> = {
  l40s_48: { label: 'L40S / A6000 (48 GB)', short: 'L40S 48GB', vramBytes: 48e9, ridgeBatch: 180 },
  h100_80: { label: 'H100 / A100 (80 GB)', short: 'H100 80GB', vramBytes: 80e9, ridgeBatch: 295 },
  h200_141: { label: 'H200 (141 GB)', short: 'H200 141GB', vramBytes: 141e9, ridgeBatch: 320 },
}

export const KV_PRECISIONS: Record<KvPrecision, { label: string; bytesPerVal: number; weightScale: number }> = {
  fp16: { label: 'FP16 (2 B)', bytesPerVal: 2, weightScale: 1 },
  fp8: { label: 'FP8 (1 B · 2× smaller)', bytesPerVal: 1, weightScale: 0.5 },
  int4: { label: 'INT4 (0.5 B · 4× smaller)', bytesPerVal: 0.5, weightScale: 0.25 },
}

export const KV_PRESETS: Record<KvPreset, { label: string; hfId: string; layers: number; kvHeads: number; headDim: number; fp16WeightsBytes: number }> = {
  '8b': { label: '8B GQA (L=32, kv=8, d=128)', hfId: 'meta-llama/Llama-3.1-8B-Instruct', layers: 32, kvHeads: 8, headDim: 128, fp16WeightsBytes: 16e9 },
  '70b': { label: '70B GQA (L=80, kv=8, d=128)', hfId: 'meta-llama/Llama-3.3-70B-Instruct', layers: 80, kvHeads: 8, headDim: 128, fp16WeightsBytes: 140e9 },
  '405b': { label: '405B GQA (L=126, kv=8, d=128)', hfId: 'meta-llama/Llama-3.1-405B-Instruct', layers: 126, kvHeads: 8, headDim: 128, fp16WeightsBytes: 810e9 },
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
  kvPrecision?: KvPrecision
  gpuTarget?: GpuTarget
  decodeTokPerSec: number
}

export interface AiPreset {
  id: string
  label: string
  note: string
  input: AiEnvelopeInput
}

export const AI_PRESETS: AiPreset[] = [
  { id: 'rag', label: 'Support RAG Bot', note: 'Short prompt, high cache hit', input: { dailyRequests: 250_000, avgInputTokens: 3_500, avgOutputTokens: 350, cacheHitPct: 75, inputPricePerM: 1, outputPricePerM: 4, contextWindowTokens: 128_000, concurrentReqs: 32, kvPreset: '8b', kvPrecision: 'fp16', decodeTokPerSec: 95 } },
  { id: 'coding', label: 'Autonomous Coding Agent', note: 'Long context, multi-turn cache', input: { dailyRequests: 100_000, avgInputTokens: 24_000, avgOutputTokens: 1_200, cacheHitPct: 85, inputPricePerM: 3, outputPricePerM: 15, contextWindowTokens: 200_000, concurrentReqs: 16, kvPreset: '70b', kvPrecision: 'fp16', decodeTokPerSec: 60 } },
  { id: 'chat', label: 'Consumer Chat', note: 'High QPS, balanced tokens', input: { dailyRequests: 1_000_000, avgInputTokens: 1_800, avgOutputTokens: 450, cacheHitPct: 40, inputPricePerM: 0.5, outputPricePerM: 1.5, contextWindowTokens: 128_000, concurrentReqs: 64, kvPreset: '8b', kvPrecision: 'fp8', decodeTokPerSec: 110 } },
  { id: 'research', label: 'Deep Research Agent', note: 'Heavy context, large model', input: { dailyRequests: 25_000, avgInputTokens: 64_000, avgOutputTokens: 4_000, cacheHitPct: 60, inputPricePerM: 5, outputPricePerM: 20, contextWindowTokens: 128_000, concurrentReqs: 12, kvPreset: '70b', kvPrecision: 'fp8', decodeTokPerSec: 45 } },
]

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
  modelWeightsBytes: number
  runtimeOverheadBytes: number
  totalVramBytes: number
  totalH100Gpus: number
  gpuLabel: string
  gpuVramBytes: number
  totalGpusNeeded: number
  fitStatus: 'fits' | 'tight' | 'multi-gpu'
  vllmCommand: string
  maxConcurrentPerGpu: number
  rooflineRegime: 'memory-bound' | 'compute-bound'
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
  if (i.kvPrecision && !(i.kvPrecision in KV_PRECISIONS)) return 'Unknown KV precision'
  if (i.gpuTarget && !(i.gpuTarget in GPU_TARGETS)) return 'Unknown GPU target'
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
  const precKey: KvPrecision = i.kvPrecision ?? 'fp16'
  const prec = KV_PRECISIONS[precKey]
  const gpuKey: GpuTarget = i.gpuTarget ?? 'h100_80'
  const gpu = GPU_TARGETS[gpuKey]
  const kvPerReqBytes = 2 * p.layers * p.kvHeads * p.headDim * seqTokens * prec.bytesPerVal
  const kvBatchBytes = kvPerReqBytes * i.concurrentReqs
  const modelWeightsBytes = p.fp16WeightsBytes * prec.weightScale
  const totalVramBytes = modelWeightsBytes + kvBatchBytes
  const runtimeOverheadBytes = totalVramBytes * 0.1
  const gpus80GbForKv = kvBatchBytes === 0 ? 0 : Math.ceil(kvBatchBytes / (80e9 * 0.6)) // 60% VRAM budget left for KV after weights
  const totalH100Gpus = Math.max(1, Math.ceil(totalVramBytes / 80e9))
  const totalGpusNeeded = Math.max(1, Math.ceil((totalVramBytes + runtimeOverheadBytes) / gpu.vramBytes))
  const singleGpuUtilPct = ((totalVramBytes + runtimeOverheadBytes) / gpu.vramBytes) * 100
  const fitStatus: 'fits' | 'tight' | 'multi-gpu' = totalGpusNeeded > 1 ? 'multi-gpu' : singleGpuUtilPct >= 80 ? 'tight' : 'fits'
  const maxConcurrentPerGpu = kvPerReqBytes > 0 ? Math.max(0, Math.floor((gpu.vramBytes * 0.6) / kvPerReqBytes)) : 0
  const rooflineRegime: 'memory-bound' | 'compute-bound' = i.concurrentReqs < 250 ? 'memory-bound' : 'compute-bound'
  const kvFlag = precKey === 'fp8' ? ' --kv-cache-dtype fp8' : precKey === 'int4' ? ' --quantization awq' : ''
  const maxModelLen = Math.min(i.contextWindowTokens, Math.max(4096, Math.ceil(seqTokens / 1024) * 1024))
  const vllmCommand = `vllm serve ${p.hfId} --tensor-parallel-size ${totalGpusNeeded} --gpu-memory-utilization 0.90 --max-model-len ${maxModelLen}${kvFlag}`

  const steps: AiStep[] = [
    { label: 'Input tokens / day', working: `${i.dailyRequests.toLocaleString('en-US')} req × ${i.avgInputTokens.toLocaleString('en-US')} tok`, display: `${totalInputM.toFixed(2)} M` },
    { label: 'Output tokens / day', working: `${i.dailyRequests.toLocaleString('en-US')} req × ${i.avgOutputTokens.toLocaleString('en-US')} tok`, display: `${totalOutputM.toFixed(2)} M` },
    { label: 'Daily cost (no cache)', working: `(${totalInputM.toFixed(1)}M × $${i.inputPricePerM}) + (${totalOutputM.toFixed(1)}M × $${i.outputPricePerM})`, display: usd(dailyCostUncachedUsd) },
    { label: 'Daily cost (prefix cache)', working: `${i.cacheHitPct}% hit at 0.1× input price + output`, display: `${usd(dailyCostCachedUsd)} (−${savingsPct.toFixed(0)}%)` },
    { label: 'Monthly cost (30 days)', working: `daily cached cost × 30`, display: usd(monthlyCostCachedUsd) },
    { label: 'Context window used', working: `(${i.avgInputTokens.toLocaleString('en-US')} + ${i.avgOutputTokens.toLocaleString('en-US')}) ÷ ${i.contextWindowTokens.toLocaleString('en-US')}`, display: `${contextUsedPct.toFixed(1)}%` },
    { label: 'Estimated TTFT (prefill)', working: `120 ms overhead + 0.04 ms × ${i.avgInputTokens} input tok`, display: `${Math.round(ttftMs)} ms` },
    { label: 'Decode duration', working: `${i.avgOutputTokens} output tok ÷ ${i.decodeTokPerSec} tok/s`, display: `${decodeSec.toFixed(2)} s` },
    { label: `KV-cache per request (${precKey.toUpperCase()})`, working: `2 × ${p.layers}L × ${p.kvHeads}kv × ${p.headDim}d × ${seqTokens.toLocaleString('en-US')} × ${prec.bytesPerVal} B`, display: human(kvPerReqBytes, 'bytes') },
    { label: `KV-cache for ${i.concurrentReqs} concurrent`, working: `per-request KV × ${i.concurrentReqs} active`, display: human(kvBatchBytes, 'bytes') },
    { label: 'Model weights + KV + 10% runtime', working: `${human(modelWeightsBytes, 'bytes')} + ${human(kvBatchBytes, 'bytes')} + ${human(runtimeOverheadBytes, 'bytes')}`, display: `${human(totalVramBytes + runtimeOverheadBytes, 'bytes')} (${totalGpusNeeded}× ${gpu.short})` },
    { label: '80 GB GPUs needed for KV', working: `KV batch ÷ (48 GB usable KV per H100/A100)`, display: `${gpus80GbForKv} GPU${gpus80GbForKv === 1 ? '' : 's'}` },
  ]
  return {
    steps, dailyCostUncachedUsd, dailyCostCachedUsd, monthlyCostCachedUsd, savingsPct,
    ttftMs, decodeSec, totalLatencySec, kvPerReqBytes, kvBatchBytes,
    modelWeightsBytes, runtimeOverheadBytes, totalVramBytes, totalH100Gpus,
    gpuLabel: gpu.short, gpuVramBytes: gpu.vramBytes, totalGpusNeeded, fitStatus, vllmCommand,
    maxConcurrentPerGpu, rooflineRegime, gpus80GbForKv, contextUsedPct,
  }
}

// ---------------------------------------------------------------- Queueing & Tail Latency Simulator

export interface QueueTailInput {
  utilizationPct: number
  serviceTimeMs: number
  serviceCvSq: number
  fanoutServers: number
  slowServerPct: number
  hedged: boolean
}

export interface QueuePreset {
  id: string
  label: string
  note: string
  input: QueueTailInput
}

export const QUEUE_PRESETS: QueuePreset[] = [
  { id: 'healthy', label: 'Healthy Payment API', note: '55% utilized, predictable', input: { utilizationPct: 55, serviceTimeMs: 25, serviceCvSq: 0.5, fanoutServers: 10, slowServerPct: 1, hedged: false } },
  { id: 'cliff', label: 'Flash Sale Cliff', note: '92% utilized hockey-stick', input: { utilizationPct: 92, serviceTimeMs: 40, serviceCvSq: 2, fanoutServers: 25, slowServerPct: 2, hedged: false } },
  { id: 'fanout', label: '100-Server Fan-out', note: '63% chance of slow tail', input: { utilizationPct: 68, serviceTimeMs: 20, serviceCvSq: 1, fanoutServers: 100, slowServerPct: 1, hedged: false } },
  { id: 'hedged', label: 'Hedged Tail Rescue', note: 'p95 hedge cuts tail 100×', input: { utilizationPct: 68, serviceTimeMs: 20, serviceCvSq: 1, fanoutServers: 100, slowServerPct: 1, hedged: true } },
]

export interface QueueTailResult {
  rho: number
  waitMs: number
  totalMs: number
  multiplier: number
  curve: { rhoPct: number; multiplier: number }[]
  pSlowUnhedgedPct: number
  pSlowHedgedPct: number
  effectiveSlowPct: number
  extraLoadPct: number
  safeRhoFor2xPct: number
  inFlightAt100Rps: number
}

export function estimateQueueTail(i: QueueTailInput): QueueTailResult {
  const rho = Math.min(0.98, Math.max(0.05, i.utilizationPct / 100))
  const varFactor = (1 + Math.max(0, i.serviceCvSq)) / 2
  const waitMs = (rho / (1 - rho)) * varFactor * i.serviceTimeMs
  const totalMs = i.serviceTimeMs + waitMs
  const multiplier = totalMs / i.serviceTimeMs
  const safeRhoFor2xPct = Math.round((1 / (1 + varFactor)) * 100)
  const inFlightAt100Rps = 100 * (totalMs / 1000)

  const curve: { rhoPct: number; multiplier: number }[] = []
  for (let pct = 5; pct <= 95; pct += 5) {
    const r = pct / 100
    curve.push({ rhoPct: pct, multiplier: 1 + (r / (1 - r)) * varFactor })
  }

  const p = Math.min(0.5, Math.max(0, i.slowServerPct / 100))
  const n = Math.max(1, Math.round(i.fanoutServers))
  const pSlowUnhedgedPct = (1 - Math.pow(1 - p, n)) * 100
  const pSlowHedgedPct = (1 - Math.pow(1 - p * p, n)) * 100
  return {
    rho, waitMs, totalMs, multiplier, curve,
    pSlowUnhedgedPct, pSlowHedgedPct,
    effectiveSlowPct: i.hedged ? pSlowHedgedPct : pSlowUnhedgedPct,
    extraLoadPct: i.hedged ? 5 : 0,
    safeRhoFor2xPct,
    inFlightAt100Rps,
  }
}

// ---------------------------------------------------------------- Storage & Consistent Hash Ring Simulator

export interface StorageRingInput {
  nodes: number
  vnodes: number
  bloomItems: number
  bloomFpPct: number
  totalRows: number
  lsmDataGB: number
}

export interface StoragePreset {
  id: string
  label: string
  note: string
  input: StorageRingInput
}

export const STORAGE_PRESETS: StoragePreset[] = [
  { id: 'dynamo', label: 'Dynamo / Cassandra', note: '6 nodes · LSM wide-column', input: { nodes: 6, vnodes: 128, bloomItems: 5_000_000, bloomFpPct: 1, totalRows: 2_000_000_000, lsmDataGB: 2000 } },
  { id: 'redis', label: 'Redis Cluster', note: '8 shards · high vnode balance', input: { nodes: 8, vnodes: 200, bloomItems: 2_000_000, bloomFpPct: 0.5, totalRows: 500_000_000, lsmDataGB: 250 } },
  { id: 'rocksdb', label: 'RocksDB Write-Heavy', note: '4 nodes · tight 0.1% Bloom', input: { nodes: 4, vnodes: 64, bloomItems: 20_000_000, bloomFpPct: 0.1, totalRows: 5_000_000_000, lsmDataGB: 5000 } },
  { id: 'postgres', label: 'Postgres OLTP Shard', note: '3 nodes · balanced B-Tree', input: { nodes: 3, vnodes: 100, bloomItems: 1_000_000, bloomFpPct: 1, totalRows: 1_000_000_000, lsmDataGB: 500 } },
]

/** Deterministic FNV-1a double-hash probe positions for visualizing a Bloom filter key lookup. */
export function bloomProbeIndices(key: string, bits: number, hashes: number): number[] {
  const m = Math.max(1, Math.round(bits))
  const k = Math.max(1, Math.min(m, Math.round(hashes)))
  let h1 = 0x811c9dc5
  let h2 = 0x9e3779b9
  const text = key.trim() || 'sample'
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0
    h2 = Math.imul(h2 ^ (c + i * 31), 0x85ebca6b) >>> 0
  }
  const step = (h2 | 1) >>> 0
  const out: number[] = []
  for (let i = 0; i < k; i++) {
    out.push(((h1 + Math.imul(i, step)) >>> 0) % m)
  }
  return out
}

export interface RingArc { nodeIdx: number; startDeg: number; endDeg: number; movesOnAdd: boolean }

export interface StorageRingResult {
  migrationPct: number
  sigmaPct: number
  arcs: RingArc[]
  bloomBitsPerItem: number
  bloomBytes: number
  bloomHashes: number
  btreeHeight: number
  lsmLevels: number
  lsmWastedReadsWithBloom: number
}

export function estimateStorageRing(i: StorageRingInput): StorageRingResult {
  const nodes = Math.max(2, Math.min(12, Math.round(i.nodes)))
  const vnodes = Math.max(1, Math.min(400, Math.round(i.vnodes)))
  const migrationPct = (1 / (nodes + 1)) * 100
  const sigmaPct = (1 / Math.sqrt(vnodes)) * 100

  // Deterministic interleaved ring slices representing virtual nodes; previewing N+1 slices one arc worth 360/(N+1).
  const displayVnodes = Math.min(6, Math.max(1, Math.round(vnodes / 40)))
  const totalSlots = nodes * displayVnodes
  const step = 360 / totalSlots
  const newNodeAngle = 360 * (1 / (nodes + 1))
  const arcs: RingArc[] = []
  for (let s = 0; s < totalSlots; s++) {
    const startDeg = s * step
    const endDeg = startDeg + step
    const movesOnAdd = startDeg < newNodeAngle
    arcs.push({ nodeIdx: s % nodes, startDeg, endDeg, movesOnAdd })
  }

  const p = Math.min(0.2, Math.max(0.0001, i.bloomFpPct / 100))
  const ln2 = Math.LN2
  const bloomBitsPerItem = -Math.log(p) / (ln2 * ln2)
  const bloomBytes = (bloomBitsPerItem * Math.max(0, i.bloomItems)) / 8
  const bloomHashes = Math.max(1, Math.round(bloomBitsPerItem * ln2))

  const rows = Math.max(1, i.totalRows)
  const btreeHeight = Math.max(1, Math.ceil(Math.log(rows) / Math.log(500)))
  const lsmBytes = Math.max(64e6, i.lsmDataGB * 1e9)
  const lsmLevels = Math.max(1, Math.ceil(Math.log10(lsmBytes / 64e6)))
  const lsmWastedReadsWithBloom = lsmLevels * p

  return {
    migrationPct, sigmaPct, arcs,
    bloomBitsPerItem, bloomBytes, bloomHashes,
    btreeHeight, lsmLevels, lsmWastedReadsWithBloom,
  }
}
