import { afterEach, describe, expect, it, vi } from 'vitest'
import { OpSchema } from '../../shared/schemas'
import { fallbackUpcomingContests, readContests, readLeetCodeSync, setDevLeetCode } from '../../worker/leetcode'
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
})
