// Live LeetCode public GraphQL integration (same endpoint used by @mcpfun/mcp-server-leetcode).
// No cookies or passwords: reads only public contests, daily challenge, and a user's public profile / recent ACs.
import type { LeetCodeContest, LeetCodeDaily, LeetCodeProfile, LeetCodeRecentContest, LeetCodeSubmission } from '../shared/state'
import type { Env } from './env'

const LC_GRAPHQL = 'https://leetcode.com/graphql'
const USERNAME_RE = /^[a-zA-Z0-9_-]{1,40}$/
const DAY_S = 86_400

// Verified live anchors (2026-12-27):
// Weekly Contest 535: Sun 3 Jan 2027 08:00 AM IST = 1798943400 (every 7 days)
// Biweekly Contest 199: Sat 2 Jan 2027 08:00 PM IST = 1798900200 (every 14 days)
const WEEKLY_ANCHOR = { num: 535, start: 1798943400, period: 7 * DAY_S }
const BIWEEKLY_ANCHOR = { num: 199, start: 1798900200, period: 14 * DAY_S }

export interface ContestsAnswer {
  ok: boolean
  live: boolean
  contests: LeetCodeContest[]
  pastContests: LeetCodeContest[]
  daily: LeetCodeDaily | null
  fetchedAt: string
}

export interface LeetCodeSyncAnswer {
  configured: boolean
  ok: boolean
  error: string | null
  profile: LeetCodeProfile | null
}

/** Deterministic IST contest fallback so the app always shows upcoming Weekly & Biweekly contests even offline. */
export function fallbackUpcomingContests(nowMs: number = Date.now()): LeetCodeContest[] {
  const nowS = Math.floor(nowMs / 1000)
  const nextOf = (a: { num: number; start: number; period: number }, kind: 'weekly' | 'biweekly'): LeetCodeContest => {
    // keep a contest visible until it finishes (start + 90m)
    const steps = Math.max(0, Math.ceil((nowS - (a.start + 5400)) / a.period))
    const num = a.num + steps
    const startTime = a.start + steps * a.period
    const label = kind === 'weekly' ? 'Weekly' : 'Biweekly'
    return {
      title: `${label} Contest ${num}`,
      titleSlug: `${kind}-contest-${num}`,
      startTime,
      duration: 5400,
      kind,
    }
  }
  return [nextOf(WEEKLY_ANCHOR, 'weekly'), nextOf(BIWEEKLY_ANCHOR, 'biweekly')].sort((a, b) => a.startTime - b.startTime)
}

/** Deterministic IST fallback for the most recent ended Weekly & Biweekly contests. */
export function fallbackPastContests(nowMs: number = Date.now()): LeetCodeContest[] {
  const nowS = Math.floor(nowMs / 1000)
  const prevOf = (a: { num: number; start: number; period: number }, kind: 'weekly' | 'biweekly'): LeetCodeContest => {
    const steps = Math.floor((nowS - (a.start + 5400)) / a.period)
    const num = a.num + steps
    const startTime = a.start + steps * a.period
    const label = kind === 'weekly' ? 'Weekly' : 'Biweekly'
    return {
      title: `${label} Contest ${num}`,
      titleSlug: `${kind}-contest-${num}`,
      startTime,
      duration: 5400,
      kind,
    }
  }
  return [prevOf(WEEKLY_ANCHOR, 'weekly'), prevOf(BIWEEKLY_ANCHOR, 'biweekly')]
    .filter((c) => c.startTime + c.duration <= nowS)
    .sort((a, b) => b.startTime - a.startTime)
}

async function queryLeetCode<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(LC_GRAPHQL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com',
      'User-Agent': 'EscapeVelocity/1.0',
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(8_000),
  })
  if (!res.ok) throw new Error(`LeetCode answered ${res.status}`)
  const json = (await res.json()) as { data?: T; errors?: { message?: string }[] }
  if (!json.data) throw new Error(json.errors?.[0]?.message || 'Empty LeetCode GraphQL response')
  return json.data
}

const CONTESTS_QUERY = `query {
  activeDailyCodingChallengeQuestion {
    date
    question { questionFrontendId title titleSlug difficulty acRate topicTags { name } }
  }
  topTwoContests { title titleSlug startTime duration }
  pastContests(pageNo: 1, numPerPage: 4) {
    data { title titleSlug startTime duration }
  }
}`

const PROFILE_QUERY = `query evProfile($username: String!, $limit: Int!) {
  matchedUser(username: $username) {
    username
    submitStatsGlobal { acSubmissionNum { difficulty count } }
  }
  userContestRanking(username: $username) {
    attendedContestsCount
    rating
    globalRanking
    topPercentage
  }
  userContestRankingHistory(username: $username) {
    attended
    rating
    ranking
    problemsSolved
    totalProblems
    contest { title startTime }
  }
  recentAcSubmissionList(username: $username, limit: $limit) {
    title
    titleSlug
    timestamp
  }
}`

let contestsCache: { at: number; value: ContestsAnswer } | null = null
const profileCache = new Map<string, { at: number; value: LeetCodeSyncAnswer }>()

// Test hook (dev only): never active in production.
let devMock: { contests?: ContestsAnswer; profile?: LeetCodeProfile | null } | null = null
export const setDevLeetCode = (mock: { contests?: ContestsAnswer; profile?: LeetCodeProfile | null } | null) => {
  devMock = mock
  contestsCache = null
  profileCache.clear()
}

export async function readContests(env: Env, force = false): Promise<ContestsAnswer> {
  if (env.ENVIRONMENT === 'dev' && devMock?.contests) return devMock.contests
  const now = Date.now()
  if (!force && contestsCache && now - contestsCache.at < 10 * 60_000) return contestsCache.value
  try {
    const data = await queryLeetCode<{
      activeDailyCodingChallengeQuestion?: {
        date?: string
        question?: {
          questionFrontendId?: string
          title?: string
          titleSlug?: string
          difficulty?: string
          acRate?: number
          topicTags?: { name?: string }[]
        }
      }
      topTwoContests?: { title?: string; titleSlug?: string; startTime?: number; duration?: number }[]
      pastContests?: { data?: { title?: string; titleSlug?: string; startTime?: number; duration?: number }[] }
    }>(CONTESTS_QUERY)
    const parseContestList = (arr?: { title?: string; titleSlug?: string; startTime?: number; duration?: number }[]) =>
      (arr ?? [])
        .filter((c): c is { title: string; titleSlug: string; startTime: number; duration: number } =>
          typeof c.title === 'string' && typeof c.titleSlug === 'string' && typeof c.startTime === 'number' && typeof c.duration === 'number')
        .map((c): LeetCodeContest => ({
          title: c.title,
          titleSlug: c.titleSlug,
          startTime: c.startTime,
          duration: c.duration,
          kind: /biweekly/i.test(c.titleSlug) ? 'biweekly' : 'weekly',
        }))
    const rawContests = parseContestList(data.topTwoContests).sort((a, b) => a.startTime - b.startTime)
    const rawPast = parseContestList(data.pastContests?.data).sort((a, b) => b.startTime - a.startTime)
    const dq = data.activeDailyCodingChallengeQuestion
    const q = dq?.question
    const diff = q?.difficulty
    const acRate = typeof q?.acRate === 'number' && Number.isFinite(q.acRate) ? Math.round(q.acRate) : undefined
    const topicTags = Array.isArray(q?.topicTags)
      ? q.topicTags.map((t) => t?.name).filter((n): n is string => typeof n === 'string' && n.trim().length > 0).slice(0, 3)
      : undefined
    const daily: LeetCodeDaily | null =
      dq?.date && q?.title && q?.titleSlug && (diff === 'Easy' || diff === 'Medium' || diff === 'Hard')
        ? {
            date: dq.date,
            title: q.title,
            titleSlug: q.titleSlug,
            difficulty: diff,
            frontendId: String(q.questionFrontendId ?? ''),
            ...(acRate !== undefined ? { acRate } : {}),
            ...(topicTags && topicTags.length > 0 ? { topicTags } : {}),
          }
        : null
    const value: ContestsAnswer = {
      ok: true,
      live: rawContests.length > 0 || rawPast.length > 0,
      contests: rawContests.length > 0 ? rawContests : fallbackUpcomingContests(now),
      pastContests: rawPast.length > 0 ? rawPast : fallbackPastContests(now),
      daily,
      fetchedAt: new Date(now).toISOString(),
    }
    contestsCache = { at: now, value }
    return value
  } catch {
    const value: ContestsAnswer = {
      ok: true,
      live: false,
      contests: fallbackUpcomingContests(now),
      pastContests: fallbackPastContests(now),
      daily: null,
      fetchedAt: new Date(now).toISOString(),
    }
    contestsCache = { at: now, value }
    return value
  }
}

async function savedUsername(db: D1Database): Promise<string> {
  const row = await db
    .prepare("SELECT body AS value FROM note WHERE kind = 'free' AND ref_id = 'cfg:leetcode_username' ORDER BY updated_at DESC LIMIT 1")
    .first<{ value: string }>()
  return (row?.value ?? '').trim()
}

export async function readLeetCodeSync(env: Env, usernameOverride?: string, force = false): Promise<LeetCodeSyncAnswer> {
  if (env.ENVIRONMENT === 'dev' && devMock && 'profile' in devMock) {
    if (!devMock.profile) return { configured: false, ok: false, error: null, profile: null }
    return { configured: true, ok: true, error: null, profile: devMock.profile }
  }
  const username = (usernameOverride ?? (await savedUsername(env.DB))).trim()
  if (!username) return { configured: false, ok: false, error: null, profile: null }
  if (!USERNAME_RE.test(username)) {
    return { configured: true, ok: false, error: 'Invalid LeetCode username (letters, numbers, - and _ only).', profile: null }
  }
  const key = username.toLowerCase()
  const now = Date.now()
  const cached = profileCache.get(key)
  if (!force && cached && now - cached.at < 2 * 60_000) return cached.value
  try {
    const data = await queryLeetCode<{
      matchedUser?: {
        username?: string
        submitStatsGlobal?: { acSubmissionNum?: { difficulty: string; count: number }[] }
      } | null
      userContestRanking?: {
        attendedContestsCount?: number
        rating?: number
        globalRanking?: number
        topPercentage?: number
      } | null
      userContestRankingHistory?: {
        attended?: boolean
        rating?: number
        ranking?: number
        problemsSolved?: number
        totalProblems?: number
        contest?: { title?: string; startTime?: number }
      }[] | null
      recentAcSubmissionList?: { title?: string; titleSlug?: string; timestamp?: string | number }[] | null
    }>(PROFILE_QUERY, { username, limit: 20 })
    if (!data.matchedUser) {
      const value: LeetCodeSyncAnswer = { configured: true, ok: false, error: `LeetCode user "${username}" was not found.`, profile: null }
      profileCache.set(key, { at: now, value })
      return value
    }
    const counts = data.matchedUser.submitStatsGlobal?.acSubmissionNum ?? []
    const getCount = (d: string) => Number(counts.find((c) => c.difficulty === d)?.count ?? 0)
    const cr = data.userContestRanking
    const recentContests: LeetCodeRecentContest[] = (data.userContestRankingHistory ?? [])
      .filter((h) => h.attended && h.contest?.title && typeof h.contest.startTime === 'number')
      .slice(-5)
      .reverse()
      .map((h) => ({
        title: String(h.contest?.title ?? ''),
        ranking: Math.round(Number(h.ranking ?? 0)),
        rating: Math.round(Number(h.rating ?? 0)),
        solved: Number(h.problemsSolved ?? 0),
        total: Number(h.totalProblems ?? 4),
        startTime: Number(h.contest?.startTime ?? 0),
      }))
    const recentSubmissions: LeetCodeSubmission[] = (data.recentAcSubmissionList ?? [])
      .filter((s): s is { title: string; titleSlug: string; timestamp: string | number } =>
        typeof s.title === 'string' && typeof s.titleSlug === 'string' && s.timestamp !== undefined)
      .map((s) => ({
        title: s.title,
        titleSlug: s.titleSlug.toLowerCase(),
        timestamp: Number(s.timestamp),
      }))
      .filter((s) => Number.isFinite(s.timestamp) && s.timestamp > 0)
    const profile: LeetCodeProfile = {
      username: data.matchedUser.username || username,
      easy: getCount('Easy'),
      medium: getCount('Medium'),
      hard: getCount('Hard'),
      rating: typeof cr?.rating === 'number' && Number.isFinite(cr.rating) ? Math.round(cr.rating) : null,
      globalRanking: typeof cr?.globalRanking === 'number' && cr.globalRanking > 0 ? Math.round(cr.globalRanking) : null,
      attended: Number(cr?.attendedContestsCount ?? 0),
      topPercentage: typeof cr?.topPercentage === 'number' && Number.isFinite(cr.topPercentage) ? Math.round(cr.topPercentage * 10) / 10 : null,
      recentContests,
      recentSubmissions,
    }
    const value: LeetCodeSyncAnswer = { configured: true, ok: true, error: null, profile }
    profileCache.set(key, { at: now, value })
    return value
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return { configured: true, ok: false, error: `Could not reach LeetCode: ${msg.slice(0, 120)}`, profile: null }
  }
}
