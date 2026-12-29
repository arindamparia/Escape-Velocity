// AI Staff Mock Interviewer & Rubric Grader.
// Uses OpenAI Structured Outputs when OPENAI_API_KEY is configured (sharing the daily D1 ai_usage cap),
// and falls back cleanly to a deterministic local heuristic grader in dev/E2E or when no key is set.
import { z } from 'zod'
import { AskError, spend } from './ask'
import { effortFor, modelOf } from './converse'
import type { Env } from './env'

export const MockCritiqueInputSchema = z.object({
  designName: z.string().trim().min(2).max(160),
  designTeaches: z.string().max(400).optional(),
  designDerive: z.string().max(500).optional(),
  notes: z.string().trim().min(15).max(6000),
  phase: z.enum(['probe', 'grade']),
})

export interface MockCritiqueResult {
  summary: string
  strengths: string[]
  gaps: string[]
  followUps: [string, string]
  suggestedScores: [number, number, number, number, number, number]
  mode: 'ai' | 'local'
}

type SixDims = {
  scale: boolean
  apiSchema: boolean
  consistency: boolean
  failures: boolean
  caching: boolean
  costObs: boolean
}

function analyzeNotes(notes: string): SixDims {
  const t = notes.toLowerCase()
  return {
    scale: /\b(rps|qps|dau|mau|latency|p99|p95|ms|kb|mb|gb|tb|pb|storage|bandwidth|peak)\b/.test(t),
    apiSchema: /\b(api|endpoint|rest|grpc|post|get|schema|table|index|entity|sql|postgres|contract)\b/.test(t),
    consistency: /\b(idempoten|transaction|acid|serializ|lock|lease|fencing|strong|eventual|quorum|ledger|outbox|oversell|race)\b/.test(t),
    failures: /\b(fail|retry|backoff|jitter|dlq|dead[- ]?letter|timeout|circuit|fallback|reconcil|webhook|crash|partition|outage)\b/.test(t),
    caching: /\b(cache|redis|cdn|shard|partition|consistent hash|queue|kafka|replica|fan[- ]?out|hotspot|rate limit|bloom|lsm)\b/.test(t),
    costObs: /\b(cost|bill|dollar|\$|budget|observ|trace|otel|metric|slo|sli|alert|monitor|log|token|gpu|vram|egress)\b/.test(t),
  }
}

/** Deterministic rubric critique used when OPENAI_API_KEY is absent (dev / local / E2E). */
export function localMockCritique(input: z.infer<typeof MockCritiqueInputSchema>): MockCritiqueResult {
  const dims = analyzeNotes(input.notes)
  const wordCount = input.notes.trim().split(/\s+/).length
  const strengths: string[] = []
  const gaps: string[] = []
  const candidateProbes: string[] = []

  if (dims.scale) strengths.push('Included back-of-the-envelope scale or latency numbers.')
  else {
    gaps.push('Missing concrete RPS, storage, or latency targets (p95/p99).')
    candidateProbes.push(`Estimate peak RPS, 5-year storage, and p99 latency budget for ${input.designName} — what breaks first?`)
  }
  if (dims.apiSchema) strengths.push('Addressed API contracts or data modeling.')
  else {
    gaps.push('No explicit API contract or primary database schema/indexes defined.')
    candidateProbes.push(`Write the two critical write/read endpoints and the exact primary key + index for ${input.designName}.`)
  }
  if (dims.consistency) strengths.push('Covered concurrency, locking, or consistency guarantees.')
  else {
    gaps.push('No mention of idempotency, locking, or strong vs. eventual consistency trade-offs.')
    candidateProbes.push('Two identical retries arrive at the exact same millisecond after a timeout — how do you guarantee correctness?')
  }
  if (dims.failures) strengths.push('Thought through failure modes, retries, or recovery.')
  else {
    gaps.push('Missing failure-mode handling (retries with jitter, DLQ, timeouts, or reconciliation).')
    candidateProbes.push('A downstream dependency hangs for 10 seconds instead of returning 500 — how do you stop cascading overload?')
  }
  if (dims.caching) strengths.push('Identified scaling levers such as caching, queues, or sharding.')
  else {
    gaps.push('No explicit caching, partitioning, or hotspot mitigation strategy.')
    candidateProbes.push('One hot key suddenly takes 40% of total traffic — how do you redesign to prevent shard meltdown?')
  }
  if (dims.costObs) strengths.push('Mentioned cost awareness, SLIs/SLOs, or observability.')
  else {
    gaps.push('No mention of monthly cost drivers or silent-failure observability (SLIs/traces).')
    candidateProbes.push('Success rate silently drops 3% with zero 5xx errors — how does your telemetry isolate the culprit in 5 minutes?')
  }

  const base = wordCount >= 120 ? 3 : wordCount >= 45 ? 2 : 2
  const score = (hit: boolean) => Math.min(5, Math.max(1, hit ? base + 1 : base - 1))
  const suggestedScores: [number, number, number, number, number, number] = [
    score(dims.scale),
    score(dims.apiSchema),
    score(dims.caching),
    score(dims.consistency && dims.failures),
    score(dims.costObs || (dims.consistency && dims.caching)),
    Math.min(5, Math.max(1, wordCount >= 80 ? 4 : wordCount >= 35 ? 3 : 2)),
  ]

  const fallbackProbes = [
    `What is the single riskiest assumption in your ${input.designName} design at 10× traffic?`,
    `If you had to cut monthly infrastructure cost by 3× while keeping your SLO, what would you simplify first?`,
  ]
  const followUps: [string, string] = [
    candidateProbes[0] ?? fallbackProbes[0],
    candidateProbes[1] ?? fallbackProbes[1],
  ]

  const hitCount = Object.values(dims).filter(Boolean).length
  const summary = input.phase === 'probe'
    ? `Heuristic review covered ${hitCount}/6 Staff dimensions. Address the two targeted probes below before locking your diagram.`
    : `Rubric check (local heuristic, no OpenAI key configured): covered ${hitCount}/6 core dimensions across ${wordCount} words.`

  return { summary, strengths, gaps, followUps, suggestedScores, mode: 'local' }
}

const CRITIQUE_SCHEMA = {
  name: 'mock_critique',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['summary', 'strengths', 'gaps', 'followUps', 'suggestedScores'],
    properties: {
      summary: { type: 'string' },
      strengths: { type: 'array', maxItems: 4, items: { type: 'string' } },
      gaps: { type: 'array', maxItems: 4, items: { type: 'string' } },
      followUps: { type: 'array', minItems: 2, maxItems: 2, items: { type: 'string' } },
      suggestedScores: { type: 'array', minItems: 6, maxItems: 6, items: { type: 'integer', minimum: 1, maximum: 5 } },
    },
  },
}

const SYSTEM_PROMPT = `You are a pragmatic Staff Backend Engineer conducting an SDE-2 system design interview (Razorpay / PhonePe / Stripe / Uber / Atlassian bar).
Evaluate ONLY the candidate's written notes for the given design. Be concrete, direct, and honest—never generic praise.
Score the 6 criteria strictly from 1 (missing/wrong) to 5 (production-grade with numbers & trade-offs) in this exact order:
[Requirements, API, High-level design, Deep dives, Trade-offs, Communication].
Provide 2 sharp Staff-level follow-up probes targeting the candidate's BIGGEST missing risks (idempotency, race conditions, hot keys, silent failures, retries/DLQ, cost, or AI guardrails if relevant).
Return JSON matching the schema only.`

export async function mockCritique(env: Env, body: unknown): Promise<MockCritiqueResult> {
  const parsed = MockCritiqueInputSchema.safeParse(body)
  if (!parsed.success) {
    throw new AskError('bad_request', `${parsed.error.issues[0]?.path.join('.') || 'body'}: ${parsed.error.issues[0]?.message ?? 'invalid input'}`, 400)
  }
  const input = parsed.data
  if (!env.OPENAI_API_KEY) return localMockCritique(input)

  await spend(env)
  const model = modelOf(env)
  const effort = effortFor(model)
  const userPayload = {
    phase: input.phase,
    design: input.designName,
    teaches: input.designTeaches ?? '',
    deriveQuestion: input.designDerive ?? '',
    candidateNotes: input.notes,
  }

  const call = async (useSchema: boolean, useEffort: boolean): Promise<Response> =>
    fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: JSON.stringify(userPayload) }],
        response_format: useSchema ? { type: 'json_schema', json_schema: CRITIQUE_SCHEMA } : { type: 'json_object' },
        max_completion_tokens: 700,
        ...(useEffort && effort ? { reasoning_effort: effort } : {}),
      }),
      signal: AbortSignal.timeout(25_000),
    })

  let res: Response
  try {
    res = await call(true, true)
    if (res.status === 400) {
      const msg = ((await res.json().catch(() => null)) as { error?: { message?: string } } | null)?.error?.message ?? ''
      if (/response_format|json_schema|structured/i.test(msg)) res = await call(false, true)
      else if (effort && /reasoning_effort|unsupported/i.test(msg)) res = await call(true, false)
    }
  } catch {
    throw new AskError('upstream', 'Could not reach OpenAI. Try again in a moment.', 502)
  }

  if (!res.ok) throw new AskError('upstream', `OpenAI answered ${res.status}.`, 502)
  const data = (await res.json().catch(() => null)) as { choices?: { message?: { content?: string | null } }[] } | null
  const content = data?.choices?.[0]?.message?.content?.trim()
  if (!content) throw new AskError('upstream', 'OpenAI returned an empty critique.', 502)

  let raw: unknown
  try { raw = JSON.parse(content) } catch { throw new AskError('upstream', 'OpenAI returned invalid JSON.', 502) }
  const outSchema = z.object({
    summary: z.string(),
    strengths: z.array(z.string()).max(4),
    gaps: z.array(z.string()).max(4),
    followUps: z.tuple([z.string(), z.string()]),
    suggestedScores: z.tuple([
      z.number().int().min(1).max(5),
      z.number().int().min(1).max(5),
      z.number().int().min(1).max(5),
      z.number().int().min(1).max(5),
      z.number().int().min(1).max(5),
      z.number().int().min(1).max(5),
    ]),
  })
  const checked = outSchema.safeParse(raw)
  if (!checked.success) throw new AskError('upstream', 'OpenAI returned an unexpected critique shape.', 502)
  return { ...checked.data, mode: 'ai' }
}
