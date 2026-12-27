// Client state for live LeetCode contests, daily challenge, and user recent AC submissions.
// Never blocks boot; gracefully falls back to deterministic IST contest schedule when offline.
import { signal } from '@preact/signals'
import type { LeetCodeContest, LeetCodeDaily, LeetCodeProfile } from '../../shared/state'

const DAY_S = 86_400
const WEEKLY_ANCHOR = { num: 535, start: 1798943400, period: 7 * DAY_S }
const BIWEEKLY_ANCHOR = { num: 199, start: 1798900200, period: 14 * DAY_S }

export function localUpcomingContests(nowMs: number = Date.now()): LeetCodeContest[] {
  const nowS = Math.floor(nowMs / 1000)
  const nextOf = (a: { num: number; start: number; period: number }, kind: 'weekly' | 'biweekly'): LeetCodeContest => {
    const steps = Math.max(0, Math.ceil((nowS - (a.start + 5400)) / a.period))
    const num = a.num + steps
    return {
      title: `${kind === 'weekly' ? 'Weekly' : 'Biweekly'} Contest ${num}`,
      titleSlug: `${kind}-contest-${num}`,
      startTime: a.start + steps * a.period,
      duration: 5400,
      kind,
    }
  }
  return [nextOf(WEEKLY_ANCHOR, 'weekly'), nextOf(BIWEEKLY_ANCHOR, 'biweekly')].sort((a, b) => a.startTime - b.startTime)
}

export type LeetCodeProfileState =
  | { status: 'idle' | 'loading' | 'unconfigured' | 'offline'; profile: LeetCodeProfile | null }
  | { status: 'ok'; profile: LeetCodeProfile }
  | { status: 'error'; profile: LeetCodeProfile | null; error: string }

export interface LeetCodeContestsState {
  status: 'idle' | 'loading' | 'ok'
  live: boolean
  contests: LeetCodeContest[]
  daily: LeetCodeDaily | null
}

export const leetcodeProfile = signal<LeetCodeProfileState>({ status: 'idle', profile: null })
export const leetcodeContests = signal<LeetCodeContestsState>({
  status: 'idle',
  live: false,
  contests: localUpcomingContests(),
  daily: null,
})

let profileInflight: Promise<void> | null = null
let contestsInflight: Promise<void> | null = null

export function loadContests(force = false): Promise<void> {
  if (contestsInflight && !force) return contestsInflight
  contestsInflight = fetch(`/api/leetcode/contests${force ? '?force=1' : ''}`, { redirect: 'manual' })
    .then(async (r) => {
      if (!r.ok) return
      const j = (await r.json()) as { live?: boolean; contests?: LeetCodeContest[]; daily?: LeetCodeDaily | null }
      if (Array.isArray(j.contests) && j.contests.length) {
        leetcodeContests.value = { status: 'ok', live: !!j.live, contests: j.contests, daily: j.daily ?? null }
      }
    })
    .catch(() => {
      leetcodeContests.value = { ...leetcodeContests.peek(), status: 'ok', live: false }
    })
  return contestsInflight
}

export function loadLeetCode(force = false, username?: string): Promise<void> {
  if (profileInflight && !force && !username) return profileInflight
  const prev = leetcodeProfile.peek().profile
  if (force || username) leetcodeProfile.value = { status: 'loading', profile: prev }
  const params = new URLSearchParams()
  if (force) params.set('force', '1')
  if (username) params.set('username', username)
  const qs = params.toString()
  profileInflight = fetch(`/api/leetcode/sync${qs ? `?${qs}` : ''}`, { redirect: 'manual' })
    .then(async (r): Promise<LeetCodeProfileState> => {
      if (r.status === 401 || !r.ok) return { status: 'offline', profile: prev }
      const a = (await r.json()) as { configured: boolean; ok: boolean; error: string | null; profile: LeetCodeProfile | null }
      if (!a.configured) return { status: 'unconfigured', profile: null }
      return a.ok && a.profile
        ? { status: 'ok', profile: a.profile }
        : { status: 'error', profile: null, error: a.error ?? 'Could not reach LeetCode.' }
    }, (): LeetCodeProfileState => ({ status: 'offline', profile: prev }))
    .then((s) => { leetcodeProfile.value = s })
  return profileInflight
}

/** Lazy load once on app open (never delays first paint). */
export function readLeetCodeOnOpen(): void {
  void loadContests()
  void loadLeetCode()
}

/** Human-readable IST contest start label + countdown. */
export function formatContestIst(startTimeSec: number, nowMs: number = Date.now()): { label: string; countdown: string; live: boolean } {
  const startMs = startTimeSec * 1000
  const label = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(startMs) + ' IST'
  const diffMin = Math.round((startMs - nowMs) / 60_000)
  if (diffMin <= 0 && diffMin >= -90) return { label, countdown: 'Live now', live: true }
  if (diffMin < -90) return { label, countdown: 'Ended', live: false }
  const d = Math.floor(diffMin / 1440)
  const h = Math.floor((diffMin % 1440) / 60)
  const m = diffMin % 60
  const countdown = d > 0 ? `in ${d}d ${h}h` : h > 0 ? `in ${h}h ${m}m` : `in ${m}m`
  return { label, countdown, live: false }
}
