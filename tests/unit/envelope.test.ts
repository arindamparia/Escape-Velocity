import { describe, expect, it } from 'vitest'
import { estimate, estimateAi, human, validateAiEnvelope, validateEnvelope, type AiEnvelopeInput, type EnvelopeInput } from '../../src/lib/envelope'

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
})
