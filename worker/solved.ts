// The list of problems solved in AlgoTracker (algotracker.xyz, the owner's DSA tracker), read live from its Neon database
// each time the Progress page asks. Nothing is copied into this app's own database.
import { neon } from '@neondatabase/serverless'
import type { Env } from './env'

import type { SolvedProblem as Solved } from '../shared/state'
export type { Solved }

export interface SolvedAnswer {
  /** false until the Neon connection string is stored as a Worker secret (ALGOTRACKER_DATABASE_URL) */
  configured: boolean
  ok: boolean
  error: string | null
  solved: Solved[]
}

// The one query this app runs against AlgoTracker's database: read-only, for one user, newest first. Same rule as
// AlgoTracker's own day counts: a question counts when it is done AND has a solved_at time (ticking sets it, un-ticking
// clears it).
export const SOLVED_SQL = `SELECT q.lc_number, q.name, q.url, q.topic, q.difficulty, p.solved_at
FROM progress p JOIN questions q ON q.lc_number = p.lc_number
WHERE p.user_email = $1 AND p.is_done = TRUE AND p.solved_at IS NOT NULL
ORDER BY p.solved_at DESC, q.lc_number DESC`

interface Row { lc_number: unknown; name: unknown; url: unknown; topic: unknown; difficulty: unknown; solved_at: unknown }

/** Checks what the database answered; anything unexpected is an error rather than a half-empty list. */
export function parseSolved(rows: unknown): Solved[] {
  if (!Array.isArray(rows)) throw new Error('AlgoTracker answered with an unexpected shape')
  return rows.map((x, i) => {
    const r = x as Row
    const n = typeof r.lc_number === 'string' ? Number(r.lc_number) : r.lc_number
    const at = r.solved_at instanceof Date ? r.solved_at.toISOString() : r.solved_at
    if (typeof n !== 'number' || !Number.isFinite(n) || typeof r.name !== 'string' || typeof r.url !== 'string' || typeof at !== 'string'
      || (r.difficulty !== 'Easy' && r.difficulty !== 'Medium' && r.difficulty !== 'Hard')) throw new Error(`AlgoTracker row ${i} is not a solved problem`)
    return { lcNumber: n, name: r.name, url: r.url, topic: typeof r.topic === 'string' && r.topic.trim() ? r.topic : 'Other', difficulty: r.difficulty, solvedAt: at }
  })
}

export interface MarkAnswer {
  configured: boolean
  ok: boolean
  status: 'marked' | 'already-done' | 'not-in-catalog' | 'unconfigured' | 'readonly' | 'error'
  error: string | null
  solvedAt?: string | null
}

// Separate write-back statements (only run via POST /api/solved/mark when user logs a problem in Escape Velocity).
export const CHECK_QUESTION_SQL = `SELECT lc_number, name, url, topic, difficulty FROM questions WHERE lc_number = $1 LIMIT 1`
export const CHECK_PROGRESS_SQL = `SELECT is_done, solved_at FROM progress WHERE user_email = $1 AND lc_number = $2 LIMIT 1`
export const MARK_SOLVED_SQL = `INSERT INTO progress (user_email, lc_number, is_done, solved_at)
VALUES ($1, $2, TRUE, $3)
ON CONFLICT (user_email, lc_number) DO UPDATE
SET is_done = TRUE, solved_at = COALESCE(progress.solved_at, EXCLUDED.solved_at)`

/** Test hook (dev only): answer with this list instead of asking the database. */
let devAnswer: Solved[] | null = null
let devMarkHandler: ((lcNumber: number) => MarkAnswer) | null = null
export const setDevSolved = (list: Solved[] | null) => { devAnswer = list }
export const setDevMarkHandler = (fn: ((lcNumber: number) => MarkAnswer) | null) => { devMarkHandler = fn }

const cleanErr = (e: unknown): string => {
  const msg = e instanceof Error ? e.message : String(e)
  return msg.replace(/postgres(ql)?:\/\/\S+/gi, '[connection string]').slice(0, 160)
}

export async function readSolved(env: Env): Promise<SolvedAnswer> {
  if (env.ENVIRONMENT === 'dev' && devAnswer) return { configured: true, ok: true, error: null, solved: devAnswer }
  if (!env.ALGOTRACKER_DATABASE_URL) return { configured: false, ok: false, error: null, solved: [] }
  try {
    const rows = await neon(env.ALGOTRACKER_DATABASE_URL).query(SOLVED_SQL, [(env.ALGOTRACKER_EMAIL || env.OWNER_EMAIL).trim().toLowerCase()])
    return { configured: true, ok: true, error: null, solved: parseSolved(rows) }
  } catch (e) {
    return { configured: true, ok: false, error: `Could not read AlgoTracker: ${cleanErr(e)}`, solved: [] }
  }
}

/**
 * One-way write-back from Escape Velocity → AlgoTracker:
 *   1. If lc_number isn't in AlgoTracker's `questions` catalog, skip quietly (`not-in-catalog`).
 *   2. If already marked done with a timestamp on AlgoTracker, leave original timestamp untouched (`already-done`).
 *   3. Otherwise mark `is_done = TRUE` with `solvedAt` (`marked`).
 * Never fails silently as a read-only crash: returns status `readonly` if Neon refuses writes.
 */
export async function markSolved(env: Env, lcNumber: number, solvedAtIso?: string): Promise<MarkAnswer> {
  if (!Number.isInteger(lcNumber) || lcNumber <= 0 || lcNumber > 100000) {
    return { configured: !!env.ALGOTRACKER_DATABASE_URL, ok: false, status: 'error', error: 'Invalid LeetCode number' }
  }
  if (env.ENVIRONMENT === 'dev' && devMarkHandler) return devMarkHandler(lcNumber)
  if (!env.ALGOTRACKER_DATABASE_URL) return { configured: false, ok: false, status: 'unconfigured', error: null }
  const email = (env.ALGOTRACKER_EMAIL || env.OWNER_EMAIL).trim().toLowerCase()
  const at = solvedAtIso && !Number.isNaN(Date.parse(solvedAtIso)) ? new Date(solvedAtIso).toISOString() : new Date().toISOString()
  try {
    const sql = neon(env.ALGOTRACKER_DATABASE_URL)
    const qRows = (await sql.query(CHECK_QUESTION_SQL, [lcNumber])) as unknown[]
    if (!Array.isArray(qRows) || qRows.length === 0) {
      return { configured: true, ok: true, status: 'not-in-catalog', error: null }
    }
    const pRows = (await sql.query(CHECK_PROGRESS_SQL, [email, lcNumber])) as { is_done?: boolean; solved_at?: string | Date | null }[]
    const existing = Array.isArray(pRows) ? pRows[0] : undefined
    if (existing?.is_done && existing.solved_at) {
      const existingAt = existing.solved_at instanceof Date ? existing.solved_at.toISOString() : String(existing.solved_at)
      return { configured: true, ok: true, status: 'already-done', error: null, solvedAt: existingAt }
    }
    await sql.query(MARK_SOLVED_SQL, [email, lcNumber, at])
    return { configured: true, ok: true, status: 'marked', error: null, solvedAt: at }
  } catch (e) {
    const msg = cleanErr(e)
    const isReadonly = /read[- ]only|permission denied|insufficient privilege/i.test(msg)
    return {
      configured: true,
      ok: false,
      status: isReadonly ? 'readonly' : 'error',
      error: isReadonly
        ? 'AlgoTracker connection is read-only — saved here only.'
        : `Could not update AlgoTracker: ${msg}`,
    }
  }
}
