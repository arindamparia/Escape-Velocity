import { describe, expect, it } from 'vitest'
import {
  analyzeWebBottlenecks, bloomProbeIndices, estimate, estimateAi, estimateQueueTail, estimateStorageRing,
  estimateWebCloudCost, human, QUEUE_PRESETS, STORAGE_PRESETS, validateAiEnvelope, validateEnvelope, WEB_PRESETS,
  type AiEnvelopeInput, type EnvelopeInput,
} from '../../src/lib/envelope'

const base: EnvelopeInput = { dailyUsers: 10_000_000, actionsPerUserPerDay: 5, readsPerWrite: 100, payloadKB: 1, retentionYears: 5, peakFactor: 3 }

const aiBase: AiEnvelopeInput = {
  dailyRequests: 100_000,
  avgInputTokens: 8000,
  avgOutputTokens: 500,
  cacheHitPct: 80,
  inputPricePerM: 3,
  outputPricePerM: 15,
  contextWindowTokens: 128_000,
  concurrentReqs: 16,
  kvPreset: '70b',
  decodeTokPerSec: 60,
}

describe('envelope calculator', () => {
  it('derives requests per second and storage by hand-checkable steps', () => {
    const r = estimate(base)
    expect(r.steps[0].value).toBe(50_000_000) // requests per day
    expect(r.avgRps).toBeCloseTo(578.7, 1)
    expect(r.peakRps).toBeCloseTo(1736.1, 1)
    const writes = 50_000_000 / 101
    expect(r.steps[3].value).toBeCloseTo(writes, 6)
    expect(r.storagePerYearBytes).toBeCloseTo(writes * 1000 * 365, 0) // ~180.7 GB
    expect(r.storageRetainedBytes).toBeCloseTo(r.storagePerYearBytes * 5, 0)
    // bandwidth out = reads per second x payload
    expect(r.bandwidthOutAvgBytesPerSec).toBeCloseTo(((50_000_000 - writes) / 86_400) * 1000, 3)
    expect(r.bandwidthOutPeakBytesPerSec).toBeCloseTo(r.bandwidthOutAvgBytesPerSec * 3, 3)
  })
  it('shows working for every step', () => {
    for (const s of estimate(base).steps) expect(s.working.length).toBeGreaterThan(5)
  })
  it('handles a write-only system and zero traffic', () => {
    const w = estimate({ ...base, readsPerWrite: 0 })
    expect(w.steps[3].value).toBe(50_000_000) // every request is a write
    expect(w.bandwidthOutAvgBytesPerSec).toBe(0)
    expect(estimate({ ...base, dailyUsers: 0 }).avgRps).toBe(0)
  })
  it('validates inputs', () => {
    expect(validateEnvelope(base)).toBeNull()
    expect(validateEnvelope({ ...base, dailyUsers: -1 })).toMatch(/Daily users/)
    expect(validateEnvelope({ ...base, payloadKB: NaN })).toMatch(/Payload/)
    expect(validateEnvelope({ ...base, peakFactor: 0.5 })).toMatch(/Peak factor/)
  })
  it('formats numbers the way you would say them', () => {
    expect(human(50_000_000, 'count')).toBe('50 million')
    expect(human(578.7, 'rps')).toBe('579 req/s')
    expect(human(1736.1, 'rps')).toBe('1.74 K req/s')
    expect(human(180_693_069_306, 'bytes')).toBe('181 GB')
    expect(human(2_500_000, 'bytes/s')).toBe('2.50 MB/s')
    expect(human(0, 'bytes')).toBe('0 B')
  })
})

describe('AI & inference estimator', () => {
  it('computes token cost, prefix-cache savings, latency, and KV-cache VRAM', () => {
    const r = estimateAi(aiBase)
    expect(r.dailyCostUncachedUsd).toBeCloseTo(3150, 1) // 800M * $3 + 50M * $15
    expect(r.dailyCostCachedUsd).toBeCloseTo(1422, 1) // 2400 * 0.28 + 750
    expect(r.savingsPct).toBeCloseTo(54.86, 1)
    expect(r.monthlyCostCachedUsd).toBeCloseTo(1422 * 30, 0)
    expect(r.contextUsedPct).toBeCloseTo((8500 / 128_000) * 100, 2)
    expect(r.ttftMs).toBeCloseTo(440, 1)
    expect(r.decodeSec).toBeCloseTo(500 / 60, 2)
    // 2 * 80 * 8 * 128 * 8500 * 2 bytes ≈ 2.785 GB
    expect(r.kvPerReqBytes).toBe(2 * 80 * 8 * 128 * 8500 * 2)
    expect(r.kvBatchBytes).toBe(r.kvPerReqBytes * 16)
    expect(r.gpus80GbForKv).toBe(1)
    expect(r.steps.length).toBeGreaterThanOrEqual(10)
  })
  it('validates AI estimator inputs', () => {
    expect(validateAiEnvelope(aiBase)).toBeNull()
    expect(validateAiEnvelope({ ...aiBase, cacheHitPct: 120 })).toMatch(/0 and 100/)
    expect(validateAiEnvelope({ ...aiBase, contextWindowTokens: 0 })).toMatch(/Context window/)
    expect(validateAiEnvelope({ ...aiBase, decodeTokPerSec: 0 })).toMatch(/Decode speed/)
    expect(validateAiEnvelope({ ...aiBase, dailyRequests: -5 })).toMatch(/Daily requests/)
  })
  it('scales KV-cache VRAM and model weights with quantization precision', () => {
    const fp16 = estimateAi({ ...aiBase, kvPrecision: 'fp16' })
    const fp8 = estimateAi({ ...aiBase, kvPrecision: 'fp8' })
    const int4 = estimateAi({ ...aiBase, kvPrecision: 'int4' })
    expect(fp8.kvPerReqBytes).toBeCloseTo(fp16.kvPerReqBytes / 2, 1)
    expect(int4.kvPerReqBytes).toBeCloseTo(fp16.kvPerReqBytes / 4, 1)
    expect(fp8.modelWeightsBytes).toBeCloseTo(fp16.modelWeightsBytes / 2, 1)
    expect(fp16.rooflineRegime).toBe('memory-bound')
    expect(estimateAi({ ...aiBase, concurrentReqs: 300 }).rooflineRegime).toBe('compute-bound')
  })
  it('sizes GPUs, runtime overhead, fit status, and vLLM command across hardware targets', () => {
    const l40s = estimateAi({ ...aiBase, kvPrecision: 'fp8', gpuTarget: 'l40s_48' })
    const h100 = estimateAi({ ...aiBase, kvPrecision: 'fp8', gpuTarget: 'h100_80' })
    const h200 = estimateAi({ ...aiBase, kvPrecision: 'fp8', gpuTarget: 'h200_141' })
    expect(l40s.totalGpusNeeded).toBeGreaterThanOrEqual(h100.totalGpusNeeded)
    expect(h100.totalGpusNeeded).toBeGreaterThanOrEqual(h200.totalGpusNeeded)
    expect(h200.runtimeOverheadBytes).toBeCloseTo(h200.totalVramBytes * 0.1, 1)
    expect(h200.fitStatus).toBe('fits')
    expect(h100.vllmCommand).toContain('vllm serve meta-llama/Llama-3.3-70B-Instruct')
    expect(h100.vllmCommand).toContain('--kv-cache-dtype fp8')
    expect(h100.vllmCommand).toContain(`--tensor-parallel-size ${h100.totalGpusNeeded}`)
  })
})

describe('web bottleneck analyzer', () => {
  it('flags DB write saturation and healthy single-box fits correctly', () => {
    const light: EnvelopeInput = { dailyUsers: 100_000, actionsPerUserPerDay: 5, readsPerWrite: 10, payloadKB: 1, retentionYears: 1, peakFactor: 2 }
    const lightA = analyzeWebBottlenecks(light, estimate(light))
    expect(lightA.firstBottleneck.component).toBe('None')
    expect(lightA.firstBottleneck.severity).toBe('ok')

    const heavy = WEB_PRESETS.find((p) => p.id === 'whatsapp')!.input
    const heavyA = analyzeWebBottlenecks(heavy, estimate(heavy))
    expect(heavyA.firstBottleneck.component).toBe('DB Writes')
    expect(heavyA.firstBottleneck.severity).toBe('hot')
    expect(heavyA.indexedTotalBytes).toBeGreaterThan(heavyA.replicatedBytes)

    const ig = WEB_PRESETS.find((p) => p.id === 'instagram')!.input
    const igRes = estimate(ig)
    const igCost = estimateWebCloudCost(igRes, analyzeWebBottlenecks(ig, igRes))
    expect(igCost.dominantCategory).toBe('DB & Storage')
    expect(igCost.egressOriginUsd).toBeGreaterThan(1000)
    expect(igCost.optimizedMonthlyUsd).toBeLessThan(igCost.totalMonthlyUsd)
    expect(igCost.egressCdnUsd).toBeLessThan(igCost.egressOriginUsd)
  })
})

describe('queue & tail latency simulator', () => {
  it('models Kingman hockey-stick blow-up and hedged fan-out rescue', () => {
    const healthy = estimateQueueTail(QUEUE_PRESETS[0].input)
    const cliff = estimateQueueTail(QUEUE_PRESETS[1].input)
    expect(cliff.multiplier).toBeGreaterThan(healthy.multiplier * 5)
    expect(cliff.curve.length).toBeGreaterThan(10)

    const fanout = estimateQueueTail(QUEUE_PRESETS[2].input)
    expect(fanout.pSlowUnhedgedPct).toBeCloseTo(63.4, 0)
    expect(fanout.pSlowHedgedPct).toBeLessThan(1.1)
    expect(estimateQueueTail({ ...QUEUE_PRESETS[2].input, hedged: true }).extraLoadPct).toBe(5)
    expect(healthy.safeRhoFor2xPct).toBeGreaterThan(cliff.safeRhoFor2xPct)
    expect(cliff.inFlightAt100Rps).toBeGreaterThan(healthy.inFlightAt100Rps)
  })
})

describe('storage & consistent hash ring simulator', () => {
  it('computes 1/(N+1) key migration, Bloom filter size, and B-Tree vs LSM levels', () => {
    const r = estimateStorageRing({ nodes: 4, vnodes: 400, bloomItems: 1_000_000, bloomFpPct: 1, totalRows: 1_000_000_000, lsmDataGB: 1000 })
    expect(r.migrationPct).toBeCloseTo(20, 1)
    expect(r.sigmaPct).toBeCloseTo(5, 1)
    expect(r.bloomHashes).toBe(7)
    expect(r.bloomBitsPerItem).toBeCloseTo(9.585, 2)
    expect(r.bloomBytes).toBeCloseTo(1_198_132, -3)
    expect(r.btreeHeight).toBe(4)
    expect(r.lsmLevels).toBe(5)
    expect(r.arcs.some((a) => a.movesOnAdd)).toBe(true)
  })
  it('provides storage presets and deterministic Bloom double-hash probe indices', () => {
    expect(STORAGE_PRESETS.length).toBeGreaterThanOrEqual(4)
    const a = bloomProbeIndices('user:42', 24, 7)
    const b = bloomProbeIndices('user:42', 24, 7)
    const c = bloomProbeIndices('order:991', 24, 7)
    expect(a).toEqual(b)
    expect(a).toHaveLength(7)
    expect(a.every((idx) => idx >= 0 && idx < 24)).toBe(true)
    expect(a).not.toEqual(c)
  })
})
