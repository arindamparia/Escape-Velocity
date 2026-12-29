// One Worker serves the app (static assets) and the API. Only /api/* reaches this code
// (wrangler.jsonc: assets.run_worker_first = ["/api/*"]).
import { Hono } from 'hono'
import { OpsRequestSchema, type Op } from '../shared/schemas'
import { ask, aiStatus, AskError, reindex } from './ask'
import { mockCritique } from './mockCritique'
import { readContests, readLeetCodeSync, setDevLeetCode } from './leetcode'
import { markSolved, parseSolved, readSolved, setDevSolved } from './solved'
import { accessConfigured, verifyAccess } from './access'
import type { Env } from './env'
import { applyOps, checkAgainstPlan, OpError } from './ops'
import { readExport, readState } from './state'

function err(code: string, message: string, status: number, opId?: string): Response {
  return Response.json({ error: { code, message, ...(opId ? { opId } : {}) } }, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })
}

function json(body: unknown): Response {
  return Response.json(body, { headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })
}

export const app = new Hono<{ Bindings: Env }>().basePath('/api')

// Auth is enforced in the Worker too. The only bypass is ENVIRONMENT === 'dev' (local .dev.vars).
app.use('*', async (c, next) => {
  if (c.env.ENVIRONMENT === 'dev') return next()
  // not an expired session: sign-in itself is not set up yet, and the app says so instead of "signed out"
  if (!accessConfigured(c.env)) return err('access_not_configured', 'Cloudflare Access is not set up for this site yet', 401)
  const access = await verifyAccess(c.req.raw, c.env)
  if (!access.ok) return err('unauthorized', access.reason, 401)
  return next()
})

// Test-only (Playwright): empties every table between tests. It answers only when ENVIRONMENT === 'dev', which
// is set in .dev.vars or by the e2e web server and never in wrangler.jsonc, so a deployed Worker returns 404.
app.post('/dev/reset', async (c) => {
  if (c.env.ENVIRONMENT !== 'dev') return err('not_found', 'No such API route', 404)
  setDevSolved(null)
  setDevLeetCode(null)
  const db = c.env.DB
  await db.batch([
    db.prepare('DELETE FROM task_progress'),
    db.prepare('DELETE FROM week_log'),
    db.prepare('DELETE FROM problem_log'),
    db.prepare('DELETE FROM design_status'),
    db.prepare('DELETE FROM decision_card'),
    db.prepare('DELETE FROM note'),
    db.prepare('DELETE FROM flashcard_state'),
    db.prepare('DELETE FROM focus_session'),
    db.prepare('DELETE FROM settings'),
    db.prepare('DELETE FROM applied_op'),
    db.prepare('DELETE FROM ai_usage'),
    db.prepare('DELETE FROM growth'),
  ])
  return json({ reset: true })
})

// Test-only: pretend AlgoTracker's database answered with these rows (dev only, like the reset above).
app.post('/dev/solved', async (c) => {
  if (c.env.ENVIRONMENT !== 'dev') return err('not_found', 'No such API route', 404)
  const body = (await c.req.json().catch(() => null)) as { rows?: unknown } | null
  setDevSolved(body?.rows ? parseSolved(body.rows) : null)
  return json({ ok: true })
})

// Test-only: mock LeetCode GraphQL responses (dev only).
app.post('/dev/leetcode', async (c) => {
  if (c.env.ENVIRONMENT !== 'dev') return err('not_found', 'No such API route', 404)
  const body = (await c.req.json().catch(() => null)) as Parameters<typeof setDevLeetCode>[0]
  setDevLeetCode(body ?? null)
  return json({ ok: true })
})

app.get('/state', async (c) => json(await readState(c.env.DB)))

// Top-level re-auth bounce: Cloudflare Access intercepts unauthenticated navigations here, then returns to `next`.
app.get('/auth/login', (c) => {
  const raw = c.req.query('next') ?? '/'
  const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/'
  return c.redirect(next, 302)
})

// Problems solved in AlgoTracker, read live from its database and optionally marked done on write-back (see worker/solved.ts).
app.get('/solved', async (c) => json(await readSolved(c.env)))
app.post('/solved/mark', async (c) => {
  const body = (await c.req.json().catch(() => null)) as { lcNumber?: unknown; solvedAt?: unknown } | null
  const lcNumber = typeof body?.lcNumber === 'number' ? body.lcNumber : NaN
  const solvedAt = typeof body?.solvedAt === 'string' ? body.solvedAt : undefined
  if (!Number.isInteger(lcNumber) || lcNumber <= 0 || lcNumber > 100000) {
    return err('invalid_body', 'lcNumber must be a positive integer', 400)
  }
  return json(await markSolved(c.env, lcNumber, solvedAt))
})

// Public LeetCode contests, daily challenge, and user recent ACs (see worker/leetcode.ts).
app.get('/leetcode/contests', async (c) => json(await readContests(c.env, c.req.query('force') === '1')))
app.get('/leetcode/sync', async (c) => json(await readLeetCodeSync(c.env, c.req.query('username'), c.req.query('force') === '1')))

// The AI search (worker/ask.ts): a grounded answer, the corpus status, and the one-click semantic reindex.
app.post('/ask', async (c) => {
  const body = await c.req.json().catch(() => null)
  try {
    return json(await ask(c.env, body))
  } catch (e) {
    if (e instanceof AskError) return err(e.code, e.message, e.status)
    throw e
  }
})
app.post('/ai/mock-critique', async (c) => {
  const body = await c.req.json().catch(() => null)
  try {
    return json(await mockCritique(c.env, body))
  } catch (e) {
    if (e instanceof AskError) return err(e.code, e.message, e.status)
    return err('upstream', `Mock critique failed (${e instanceof Error ? e.message : 'unknown error'}).`, 502)
  }
})
app.get('/ai/status', async (c) => json(await aiStatus(c.env)))
app.post('/ai/reindex', async (c) => {
  try {
    return json(await reindex(c.env))
  } catch (e) {
    if (e instanceof AskError) return err(e.code, e.message, e.status)
    return err('upstream', `Indexing failed (${e instanceof Error ? e.message : 'unknown error'}). Check PINECONE_API_KEY and PINECONE_INDEX_HOST.`, 502)
  }
})

app.get('/export', async (c) => {
  const body = await readExport(c.env.DB)
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="escape-velocity-${body.exportedAt.slice(0, 10)}.json"`,
      'Cache-Control': 'no-store',
    },
  })
})

app.post('/ops', async (c) => {
  let raw: unknown
  try {
    raw = await c.req.json()
  } catch {
    return err('invalid_body', 'Request body is not valid JSON', 400)
  }

  const rawOps = (raw as { ops?: unknown } | null)?.ops
  if (Array.isArray(rawOps) && rawOps.length > 20) return err('too_many_ops', `At most 20 ops per request (got ${rawOps.length})`, 400)

  const parsed = OpsRequestSchema.safeParse(raw)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const path = issue.path.map(String)
    const idx = path[0] === 'ops' && path[1] !== undefined ? Number(path[1]) : NaN
    const opId = Number.isInteger(idx) && Array.isArray(rawOps) ? (rawOps[idx] as { opId?: unknown } | undefined)?.opId : undefined
    return err(
      path[0] === 'ops' && path.length > 1 ? 'invalid_op' : 'invalid_body',
      `${path.join('.') || 'body'}: ${issue.message}`,
      400,
      typeof opId === 'string' ? opId : undefined,
    )
  }

  try {
    const ops = parsed.data.ops as Op[]
    checkAgainstPlan(ops)
    return json(await applyOps(c.env, ops))
  } catch (e) {
    if (e instanceof OpError) return err(e.code, e.message, e.status, e.opId)
    throw e
  }
})

app.notFound(() => err('not_found', 'No such API route', 404))

app.onError((e) => {
  console.error('api error', e)
  return err('internal', 'Something went wrong on the server', 500)
})

export default {
  fetch: app.fetch,
} satisfies ExportedHandler<Env>
