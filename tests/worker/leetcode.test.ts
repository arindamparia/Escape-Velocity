import { afterEach, describe, expect, it, vi } from 'vitest'
import { OpSchema } from '../../shared/schemas'
import { fallbackPastContests, fallbackUpcomingContests, readContests, readLeetCodeSync, setDevLeetCode } from '../../worker/leetcode'
import { selectContestsForDay } from '../../src/lib/leetcode'
import type { LeetCodeContest } from '../../shared/state'
import type { Env } from '../../worker/env'

const makeEnv = (over: Partial<Env> = {}): Env => ({
  DB: {
    prepare: () => ({ first: async () => null }),
  } as unknown as D1Database,
  ASSETS: {} as Fetcher,
  ENVIRONMENT: 'production',
  PLAN_TZ: 'Asia/Kolkata',
  OWNER_EMAIL: 'me@example.com',
  ACCESS_TEAM_DOMAIN: 'example.cloudflareaccess.com',
  ACCESS_AUD: 'aud',
  ...over,
})

afterEach(() => {
  vi.unstubAllGlobals()
  setDevLeetCode(null)
})

describe('worker/leetcode', () => {
  it('validates cfg:leetcode_username note ops', () => {
    const ok = OpSchema.safeParse({
      opId: '11111111-1111-4111-8111-111111111111',
      type: 'note.upsert',
      payload: { id: '22222222-2222-4222-8222-222222222222', kind: 'free', refId: 'cfg:leetcode_username', body: 'arindam_99' },
      at: '2026-12-27T10:00:00.000Z',
    })
    expect(ok.success).toBe(true)
    const bad = OpSchema.safeParse({
      opId: '11111111-1111-4111-8111-111111111111',
      type: 'setting.set',
      payload: { key: 'leetcode_username', value: 'arindam_99' },
      at: '2026-12-27T10:00:00.000Z',
    })
    expect(bad.success).toBe(false)
  })

  it('falls back cleanly when LeetCode GraphQL fails for contests', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('down', { status: 503 })))
    const res = await readContests(makeEnv(), true)
    expect(res.ok).toBe(true)
    expect(res.live).toBe(false)
    expect(res.contests).toHaveLength(2)
  })

  it('returns unconfigured when no username is saved', async () => {
    const res = await readLeetCodeSync(makeEnv(), undefined, true)
    expect(res).toEqual({ configured: false, ok: false, error: null, profile: null })
  })

  it('rejects invalid usernames without calling LeetCode', async () => {
    const spy = vi.fn()
    vi.stubGlobal('fetch', spy)
    const res = await readLeetCodeSync(makeEnv(), 'bad user!', true)
    expect(res.ok).toBe(false)
    expect(spy).not.toHaveBeenCalled()
  })

  it('parses public profile, contest rating, and recent accepted submissions', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({
      data: {
        matchedUser: {
          username: 'arindam',
          submitStatsGlobal: {
            acSubmissionNum: [
              { difficulty: 'Easy', count: 120 },
              { difficulty: 'Medium', count: 310 },
              { difficulty: 'Hard', count: 45 },
            ],
          },
        },
        userContestRanking: { attendedContestsCount: 12, rating: 1742.4, globalRanking: 19234, topPercentage: 11.2 },
        userContestRankingHistory: [
          { attended: true, rating: 1742.4, ranking: 1400, problemsSolved: 3, totalProblems: 4, contest: { title: 'Weekly Contest 534', startTime: 1798338600 } },
        ],
        recentAcSubmissionList: [
          { title: 'Subarray Sum Equals K', titleSlug: 'subarray-sum-equals-k', timestamp: '1798340000' },
        ],
      },
    })))
    const res = await readLeetCodeSync(makeEnv(), 'arindam', true)
    expect(res.ok).toBe(true)
    expect(res.profile).toMatchObject({
      username: 'arindam',
      easy: 120,
      medium: 310,
      hard: 45,
      rating: 1742,
      attended: 12,
      recentSubmissions: [{ title: 'Subarray Sum Equals K', titleSlug: 'subarray-sum-equals-k', timestamp: 1798340000 }],
    })
  })

  it('computes upcoming Weekly (Sun 8 AM IST) and Biweekly (Sat 8 PM IST) contests deterministically', () => {
    const list = fallbackUpcomingContests(Date.parse('2026-12-27T10:00:00+05:30'))
    expect(list).toHaveLength(2)
    expect(list[0].kind).toBe('biweekly')
    expect(list[1].kind).toBe('weekly')
    expect(list[0].titleSlug).toBe('biweekly-contest-199')
    expect(list[1].titleSlug).toBe('weekly-contest-535')
    const ist = (s: number) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: 'numeric', hour12: false }).format(s * 1000)
    expect(ist(list[0].startTime)).toMatch(/Sat.*20/)
    expect(ist(list[1].startTime)).toMatch(/Sun.*0?8/)
  })

  it('parses enriched LeetCode daily (acRate, topicTags) and pastContests from GraphQL', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({
      data: {
        activeDailyCodingChallengeQuestion: {
          date: '2026-12-27',
          question: {
            questionFrontendId: '3894',
            title: 'Traffic Signal Color',
            titleSlug: 'traffic-signal-color',
            difficulty: 'Easy',
            acRate: 87.48,
            topicTags: [{ name: 'Math' }, { name: 'String' }, { name: 'Simulation' }, { name: 'Ignored' }],
          },
        },
        topTwoContests: [
          { title: 'Biweekly Contest 199', titleSlug: 'biweekly-contest-199', startTime: 1798900200, duration: 5400 },
          { title: 'Weekly Contest 535', titleSlug: 'weekly-contest-535', startTime: 1798943400, duration: 5400 },
        ],
        pastContests: {
          data: [
            { title: 'Weekly Contest 534', titleSlug: 'weekly-contest-534', startTime: 1798338600, duration: 5400 },
            { title: 'Biweekly Contest 198', titleSlug: 'biweekly-contest-198', startTime: 1797690600, duration: 5400 },
          ],
        },
      },
    })))
    const res = await readContests(makeEnv(), true)
    expect(res.live).toBe(true)
    expect(res.daily).toEqual({
      date: '2026-12-27',
      frontendId: '3894',
      title: 'Traffic Signal Color',
      titleSlug: 'traffic-signal-color',
      difficulty: 'Easy',
      acRate: 87,
      topicTags: ['Math', 'String', 'Simulation'],
    })
    expect(res.pastContests.map((c) => c.titleSlug)).toEqual(['weekly-contest-534', 'biweekly-contest-198'])
    expect(fallbackPastContests(Date.parse('2026-12-28T10:00:00+05:30')).length).toBeGreaterThanOrEqual(1)
  })

  it('selectContestsForDay matches exact Mon–Sun IST virtual/upcoming contest rules', () => {
    const bw198: LeetCodeContest = { title: 'Biweekly Contest 198', titleSlug: 'biweekly-contest-198', startTime: 1797690600, duration: 5400, kind: 'biweekly' } // Sat 19 Dec 20:00 IST
    const wk533: LeetCodeContest = { title: 'Weekly Contest 533', titleSlug: 'weekly-contest-533', startTime: 1797733800, duration: 5400, kind: 'weekly' }     // Sun 20 Dec 08:00 IST
    const wk534: LeetCodeContest = { title: 'Weekly Contest 534', titleSlug: 'weekly-contest-534', startTime: 1798338600, duration: 5400, kind: 'weekly' }     // Sun 27 Dec 08:00 IST (no Sat BW)
    const bw199: LeetCodeContest = { title: 'Biweekly Contest 199', titleSlug: 'biweekly-contest-199', startTime: 1798900200, duration: 5400, kind: 'biweekly' } // Sat 2 Jan 20:00 IST
    const wk535: LeetCodeContest = { title: 'Weekly Contest 535', titleSlug: 'weekly-contest-535', startTime: 1798943400, duration: 5400, kind: 'weekly' }     // Sun 3 Jan 08:00 IST
    const all = [bw198, wk533, wk534, bw199, wk535]
    const pick = (isoIst: string) => selectContestsForDay(all, all, Date.parse(isoIst)).map((s) => `${s.mode}:${s.contest.titleSlug}`)

    // Mon 21 Dec (after BW198+WK533 weekend): both virtual
    expect(pick('2026-12-21T10:00:00+05:30')).toEqual(['virtual:biweekly-contest-198', 'virtual:weekly-contest-533'])
    // Mon 28 Dec (after off-week Sun WK534, NO Sat BW): only WK534 virtual
    expect(pick('2026-12-28T10:00:00+05:30')).toEqual(['virtual:weekly-contest-534'])
    // Fri 1 Jan: WK534 virtual + upcoming Sat BW199 + upcoming Sun WK535
    expect(pick('2027-01-01T10:00:00+05:30')).toEqual(['virtual:weekly-contest-534', 'upcoming:biweekly-contest-199', 'upcoming:weekly-contest-535'])
    // Sat 2 Jan morning (before BW199): BW199 upcoming + WK535 upcoming
    expect(pick('2027-01-02T10:00:00+05:30')).toEqual(['upcoming:biweekly-contest-199', 'upcoming:weekly-contest-535'])
    // Sat 2 Jan 22:00 (after BW199 ends): BW199 virtual + WK535 upcoming
    expect(pick('2027-01-02T22:00:00+05:30')).toEqual(['virtual:biweekly-contest-199', 'upcoming:weekly-contest-535'])
    // Sun 3 Jan 07:00 (before WK535): BW199 virtual + WK535 upcoming
    expect(pick('2027-01-03T07:00:00+05:30')).toEqual(['virtual:biweekly-contest-199', 'upcoming:weekly-contest-535'])
    // Sun 3 Jan 11:00 (after WK535 ends): both BW199 + WK535 virtual
    expect(pick('2027-01-03T11:00:00+05:30')).toEqual(['virtual:biweekly-contest-199', 'virtual:weekly-contest-535'])
    // Thu 7 Jan (still Mon–Fri after BW199+WK535): both virtual
    expect(pick('2027-01-07T10:00:00+05:30')).toEqual(['virtual:biweekly-contest-199', 'virtual:weekly-contest-535'])
  })
})
