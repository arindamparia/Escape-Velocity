// Problems solved in AlgoTracker, read live (through the Worker) from its database. Loaded once per page load and again on
// "Refresh", and shared by the Solved problems tab and the progress tiles on Today. Every one of them was solved without AI.
import { signal } from '@preact/signals'
import type { AppState, SolvedProblem } from '../../shared/state'
import { leetcodeProfile } from './leetcode'
import { mergeProblems } from './problems'

export type SolvedState =
  | { status: 'loading'; solved: SolvedProblem[] }
  | { status: 'ok'; solved: SolvedProblem[] }
  | { status: 'unconfigured' | 'unreachable' | 'signin'; solved: SolvedProblem[] }
  | { status: 'error'; solved: SolvedProblem[]; error: string }

export interface MarkResult {
  configured: boolean
  ok: boolean
  status: 'marked' | 'already-done' | 'not-in-catalog' | 'unconfigured' | 'readonly' | 'error'
  error: string | null
  solvedAt?: string | null
}

export const algotracker = signal<SolvedState>({ status: 'loading', solved: [] })
/** Per-lcNumber status from background write-back after logging a problem here. */
export const algotrackerSyncMap = signal<Record<number, MarkResult['status']>>({})
let inflight: Promise<void> | null = null

/** Direct AlgoTracker search/problem link for any LeetCode number. */
export const algoTrackerProblemUrl = (lcNumber: number): string =>
  `https://algotracker.xyz/?q=${encodeURIComponent(String(lcNumber))}`

/** Read AlgoTracker now (`force`), or share the read already made on this page. */
export function loadSolved(force = false): Promise<void> {
  if (inflight && !force) return inflight
  if (force) algotracker.value = { status: 'loading', solved: algotracker.peek().solved }
  inflight = fetch('/api/solved', { redirect: 'manual' })
    .then(async (r): Promise<SolvedState> => {
      if (r.status === 401) return { status: 'signin', solved: [] }
      if (!r.ok) return { status: 'unreachable', solved: [] }
      const a = (await r.json()) as { configured: boolean; ok: boolean; error: string | null; solved: SolvedProblem[] }
      if (!a.configured) return { status: 'unconfigured', solved: [] }
      return a.ok ? { status: 'ok', solved: a.solved } : { status: 'error', solved: [], error: a.error ?? 'Could not read AlgoTracker' }
    }, (): SolvedState => ({ status: 'unreachable', solved: [] }))
    .then((s) => { algotracker.value = s })
  return inflight
}

/**
 * One-way write-back to AlgoTracker when a problem is logged inside Escape Velocity.
 * Never blocks or fails the local D1 log; updates local status badge when synced.
 */
export async function markAlgoTrackerSolved(lcNumber: number, problem?: { title?: string; url?: string; difficulty?: 'easy' | 'medium' | 'hard' }): Promise<MarkResult> {
  try {
    const r = await fetch('/api/solved/mark', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ lcNumber, solvedAt: new Date().toISOString() }),
    })
    if (!r.ok) {
      return { configured: true, ok: false, status: 'error', error: 'Could not reach AlgoTracker sync' }
    }
    const res = (await r.json()) as MarkResult
    algotrackerSyncMap.value = { ...algotrackerSyncMap.peek(), [lcNumber]: res.status }
    if (res.status === 'marked' && problem?.url && problem.title) {
      const cur = algotracker.peek()
      if (!cur.solved.some((s) => s.lcNumber === lcNumber)) {
        const diff = problem.difficulty === 'hard' ? 'Hard' : problem.difficulty === 'easy' ? 'Easy' : 'Medium'
        const nextSolved: SolvedProblem[] = [
          {
            lcNumber,
            name: problem.title,
            url: problem.url,
            topic: 'Escape Velocity',
            difficulty: diff,
            solvedAt: res.solvedAt ?? new Date().toISOString(),
          },
          ...cur.solved,
        ]
        algotracker.value = cur.status === 'error'
          ? { status: 'error', error: cur.error, solved: nextSolved }
          : { status: cur.status === 'loading' ? 'ok' : cur.status, solved: nextSolved }
      }
    }
    return res
  } catch {
    return { configured: true, ok: false, status: 'error', error: 'Network error syncing to AlgoTracker' }
  }
}

let solvedPollStarted = false
/** Read once when the app opens, then quietly refresh every 15 min only while the tab is visible. */
export function readSolvedOnOpen(): void {
  void loadSolved()
  if (solvedPollStarted || typeof window === 'undefined') return
  solvedPollStarted = true
  window.setInterval(() => {
    if (document.visibilityState !== 'visible') return
    void loadSolved(true)
  }, 15 * 60_000)
}

/** The state with AlgoTracker's solved problems and LeetCode recent ACs added to the ones logged here, so every number counts all three. */
export const withSolved = (s: AppState): AppState => ({
  ...s,
  problemLog: mergeProblems(s.problemLog, algotracker.value.solved, leetcodeProfile.value.profile?.recentSubmissions ?? []),
})
