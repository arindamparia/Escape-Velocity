import { describe, expect, it } from 'vitest'
import { localMockCritique } from '../../worker/mockCritique'

describe('mockCritique local rubric grader', () => {
  it('grades thin vs strong mock design notes with calibrated scores and targeted probes', () => {
    const thin = localMockCritique({
      designName: 'Payment System',
      notes: 'Add a load balancer in front of an app server and Postgres database.',
      phase: 'probe',
    })
    expect(thin.mode).toBe('local')
    expect(thin.followUps).toHaveLength(2)
    expect(thin.suggestedScores).toHaveLength(6)
    for (const s of thin.suggestedScores) expect(s >= 1 && s <= 5).toBe(true)
    expect(thin.gaps.some((g) => /idempotency/i.test(g))).toBe(true)
    expect(thin.gaps.some((g) => /cost|observability/i.test(g))).toBe(true)

    const strong = localMockCritique({
      designName: 'Payment System',
      notes: 'Peak 5000 RPS, p99 120ms, 5TB storage. REST POST /v1/payments with idempotency key in Postgres ACID ledger and transactional outbox to Kafka. Redis cache for merchant config, shard by merchant_id. Retries with exponential backoff, jitter, DLQ, and webhook reconciliation. Monthly cost budget monitored via OpenTelemetry traces and SLO alerts.',
      phase: 'grade',
    })
    const thinSum = thin.suggestedScores.reduce((a, b) => a + b, 0)
    const strongSum = strong.suggestedScores.reduce((a, b) => a + b, 0)
    expect(strongSum).toBeGreaterThan(thinSum)
    expect(strong.strengths.length).toBeGreaterThanOrEqual(5)
  })
})
