// Client state for live LeetCode contests, daily challenge, and user recent AC submissions.
// Never blocks boot; gracefully falls back to deterministic IST contest schedule when offline.
import { signal } from '@preact/signals'
import type { LeetCodeContest, LeetCodeContestSlot, LeetCodeDaily, LeetCodeProfile } from '../../shared/state'
import { calDow, kolkataToday } from './dates'

const DAY_S = 86_400
const SYNC_INTERVAL_MS = 15 * 60_000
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

export function localPastContests(nowMs: number = Date.now()): LeetCodeContest[] {
  const nowS = Math.floor(nowMs / 1000)
  const prevOf = (a: { num: number; start: number; period: number }, kind: 'weekly' | 'biweekly'): LeetCodeContest => {
    const steps = Math.floor((nowS - (a.start + 5400)) / a.period)
    const num = a.num + steps
    return {
      title: `${kind === 'weekly' ? 'Weekly' : 'Biweekly'} Contest ${num}`,
      titleSlug: `${kind}-contest-${num}`,
      startTime: a.start + steps * a.period,
      duration: 5400,
      kind,
    }
  }
  return [prevOf(WEEKLY_ANCHOR, 'weekly'), prevOf(BIWEEKLY_ANCHOR, 'biweekly')]
    .filter((c) => c.startTime + c.duration <= nowS)
    .sort((a, b) => b.startTime - a.startTime)
}

/**
 * Selects the exact contests to show for a given IST day:
 *   - Mon–Thu: Virtual test(s) from the most recent weekend (Sat Biweekly if one happened + Sun Weekly)
 *   - Friday:  Last weekend's virtual(s) + this weekend's upcoming Sat/Sun contest(s)
 *   - Saturday: If Biweekly is today: upcoming/live before end, virtual after end + upcoming Sun Weekly.
 *               If off-week Saturday: upcoming Sun Weekly.
 *   - Sunday:  Before Weekly ends: yesterday's Sat Biweekly (virtual, if any) + today's Sun Weekly (live/upcoming).
 *              After Weekly ends: weekend virtuals (Sat Biweekly if any + today's Sun Weekly).
 */
export function selectContestsForDay(
  upcoming: readonly LeetCodeContest[],
  past: readonly LeetCodeContest[],
  nowMs: number = Date.now(),
): LeetCodeContestSlot[] {
  const nowS = Math.floor(nowMs / 1000)
  const todayIst = kolkataToday(nowMs)
  const dow = calDow(todayIst) // 0=Mon .. 4=Fri, 5=Sat, 6=Sun

  const bySlug = new Map<string, LeetCodeContest>()
  for (const c of [...past, ...upcoming]) bySlug.set(c.titleSlug, c)
  const all = [...bySlug.values()]

  const ended = all.filter((c) => c.startTime + c.duration <= nowS).sort((a, b) => b.startTime - a.startTime)
  const open = all.filter((c) => c.startTime + c.duration > nowS).sort((a, b) => a.startTime - b.startTime)
  const isTodayIst = (startTime: number) => kolkataToday(startTime * 1000) === todayIst

  const lastWeekendVirtuals = (): LeetCodeContestSlot[] => {
    const sun = ended.find((c) => c.kind === 'weekly' && nowS - c.startTime <= 7 * DAY_S)
    if (!sun) return []
    const sat = ended.find((c) => c.kind === 'biweekly' && sun.startTime - c.startTime > 0 && sun.startTime - c.startTime <= 36 * 3600)
    const out: LeetCodeContestSlot[] = []
    if (sat) out.push({ contest: sat, mode: 'virtual' })
    out.push({ contest: sun, mode: 'virtual' })
    return out
  }

  const slotOpen = (c: LeetCodeContest): LeetCodeContestSlot => ({
    contest: c,
    mode: nowS >= c.startTime ? 'live' : 'upcoming',
  })

  if (dow <= 3) {
    // Mon–Thu: virtual tests from the most recent Sat/Sun weekend
    const v = lastWeekendVirtuals()
    if (v.length) return v
    return ended.slice(0, 1).map((contest) => ({ contest, mode: 'virtual' }))
  }

  if (dow === 4) {
    // Friday: virtual(s) from last weekend + upcoming Saturday/Sunday contests
    const out = [...lastWeekendVirtuals()]
    const seen = new Set(out.map((s) => s.contest.titleSlug))
    const nextSat = open.find((c) => c.kind === 'biweekly' && c.startTime - nowS <= 48 * 3600)
    const nextSun = open.find((c) => c.kind === 'weekly' && c.startTime - nowS <= 72 * 3600)
    if (nextSat && !seen.has(nextSat.titleSlug)) { out.push(slotOpen(nextSat)); seen.add(nextSat.titleSlug) }
    if (nextSun && !seen.has(nextSun.titleSlug)) { out.push(slotOpen(nextSun)); seen.add(nextSun.titleSlug) }
    return out
  }

  if (dow === 5) {
    // Saturday: virtual for Saturday once ended (live/upcoming before), plus upcoming Sunday Weekly
    const out: LeetCodeContestSlot[] = []
    const todaySat = all.find((c) => c.kind === 'biweekly' && isTodayIst(c.startTime))
    if (todaySat) {
      if (todaySat.startTime + todaySat.duration <= nowS) out.push({ contest: todaySat, mode: 'virtual' })
      else out.push(slotOpen(todaySat))
    }
    const nextSun = open.find((c) => c.kind === 'weekly' && c.startTime - nowS <= 48 * 3600)
    if (nextSun) out.push(slotOpen(nextSun))
    return out
  }

  // Sunday: before Weekly ends -> Sat virtual (if any) + Sun live/upcoming; after -> Sat (if any) + Sun both virtual
  const out: LeetCodeContestSlot[] = []
  const todaySun = all.find((c) => c.kind === 'weekly' && isTodayIst(c.startTime))
  if (todaySun) {
    const yesterdaySat = ended.find(
      (c) => c.kind === 'biweekly' && todaySun.startTime - c.startTime > 0 && todaySun.startTime - c.startTime <= 36 * 3600,
    )
    if (yesterdaySat) out.push({ contest: yesterdaySat, mode: 'virtual' })
    if (todaySun.startTime + todaySun.duration <= nowS) out.push({ contest: todaySun, mode: 'virtual' })
    else out.push(slotOpen(todaySun))
    return out
  }
  return lastWeekendVirtuals()
}

export type LeetCodeProfileState =
  | { status: 'idle' | 'loading' | 'unconfigured' | 'offline'; profile: LeetCodeProfile | null }
  | { status: 'ok'; profile: LeetCodeProfile }
  | { status: 'error'; profile: LeetCodeProfile | null; error: string }

export interface LeetCodeContestsState {
  status: 'idle' | 'loading' | 'ok'
  live: boolean
  contests: LeetCodeContest[]
  pastContests: LeetCodeContest[]
  daily: LeetCodeDaily | null
}

export const leetcodeProfile = signal<LeetCodeProfileState>({ status: 'idle', profile: null })
export const leetcodeContests = signal<LeetCodeContestsState>({
  status: 'idle',
  live: false,
  contests: localUpcomingContests(),
  pastContests: localPastContests(),
  daily: null,
})

let profileInflight: Promise<void> | null = null
let contestsInflight: Promise<void> | null = null
let pollStarted = false

export function loadContests(force = false): Promise<void> {
  if (contestsInflight && !force) return contestsInflight
  contestsInflight = fetch(`/api/leetcode/contests${force ? '?force=1' : ''}`, { redirect: 'manual' })
    .then(async (r) => {
      if (!r.ok) return
      const j = (await r.json()) as {
        live?: boolean
        contests?: LeetCodeContest[]
        pastContests?: LeetCodeContest[]
        daily?: LeetCodeDaily | null
      }
      if (Array.isArray(j.contests) && j.contests.length) {
        leetcodeContests.value = {
          status: 'ok',
          live: !!j.live,
          contests: j.contests,
          pastContests: Array.isArray(j.pastContests) ? j.pastContests : localPastContests(),
          daily: j.daily ?? null,
        }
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

/** Load on app open, then quietly refresh every 15 min only while the tab is visible. */
export function readLeetCodeOnOpen(): void {
  void loadContests()
  void loadLeetCode()
  const g = globalThis as { document?: { visibilityState?: string }; setInterval?: (fn: () => void, ms: number) => unknown }
  if (pollStarted || !g.document || !g.setInterval) return
  pollStarted = true
  g.setInterval(() => {
    if (g.document?.visibilityState !== 'visible') return
    void loadContests(true)
    void loadLeetCode(true)
  }, SYNC_INTERVAL_MS)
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
