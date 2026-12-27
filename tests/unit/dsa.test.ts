import { describe, expect, it } from 'vitest'
import { buildSolvedIndex, coldestPatterns, computePatternHealth, dailyTriadProgress, dsaRedosDue, mustDoCoverage, patternMastery, pickTodayDsa } from '../../src/lib/dsaEngine'
import { DSA_PATTERNS, DSA_PROBLEMS } from '../../src/lib/dsaSheet'
import { autoDone, mergeProblems } from '../../src/lib/problems'
import { plan } from '../../src/lib/plan'
import type { ProblemLogRow } from '../../shared/state'

describe('Striver DSA sheet integrity', () => {
  const core = DSA_PROBLEMS.filter((p) => p.tier === 'core')
  const extra = DSA_PROBLEMS.filter((p) => p.tier === 'extra')

  it('has >= 95 core problems, >= 95 extra (NeetCode 150 + Striver A2Z), zero duplicates, and rich metadata', () => {
    expect(core.length).toBeGreaterThanOrEqual(95)
    expect(extra.length).toBeGreaterThanOrEqual(95)
    expect(DSA_PROBLEMS.length).toBeGreaterThanOrEqual(210)
    expect(new Set(DSA_PROBLEMS.map((p) => p.slug)).size).toBe(DSA_PROBLEMS.length)
    expect(new Set(DSA_PROBLEMS.map((p) => p.lcNumber)).size).toBe(DSA_PROBLEMS.length)
    for (const p of DSA_PROBLEMS) {
      expect(['medium', 'hard']).toContain(p.difficulty)
      expect(['both', 'neetcode', 'striver']).toContain(p.source)
      expect(p.targetMin).toBeGreaterThanOrEqual(25)
      expect(p.complexity.length).toBeGreaterThan(5)
      expect(p.approachHint.length).toBeGreaterThan(10)
    }
    const coveredPatterns = new Set(core.map((p) => p.pattern))
    expect(DSA_PATTERNS.map((p) => p.id).filter((id) => !coveredPatterns.has(id))).toEqual([])
    const coveredWeeks = new Set(core.map((p) => p.week))
    for (let w = 1; w <= 13; w++) expect(coveredWeeks.has(w), `week ${w}`).toBe(true)
    const idx = buildSolvedIndex([], [])
    expect(mustDoCoverage(idx).total).toBeGreaterThanOrEqual(65)
  })

  it('keeps Slot 3 defaulting to advanced patterns on weekdays while allowing manual swaps', () => {
    const idx = buildSolvedIndex([], [])
    const mon = pickTodayDsa(1, 1, false, idx, new Set(), '2026-12-28')
    expect(mon.triad[2].problem.isAdvanced).toBe(true)
    const skipped = new Set<string>()
    for (let step = 0; step < 5; step++) {
      const pick = pickTodayDsa(1, 1, false, idx, skipped, '2026-12-28')
      expect(pick.triad[2].problem.isAdvanced, `swap ${step}`).toBe(true)
      skipped.add(pick.triad[2].problem.slug)
    }
    const health = computePatternHealth(idx, [], '2026-12-28')
    expect(health.get('dp-foundations')?.daysSinceLast).toBeNull()
    expect(health.get('dp-foundations')?.healthScore).toBe(0)
  })

  it('breaks the Arrays trap in Week 1 across 5 distinct patterns', () => {
    const w1Days = core.filter((p) => p.week === 1 && !p.boss)
    expect(new Set(w1Days.map((p) => p.pattern)).size).toBe(5)
  })
})

describe('Daily 3 Triad & mastery', () => {
  it('always produces 3 distinct Medium/Hard problems for every week (1–13) and day (0–6)', () => {
    const idx = buildSolvedIndex([], [])
    for (let w = 1; w <= 13; w++) {
      for (let d = 0; d <= 6; d++) {
        const pick = pickTodayDsa(w, d, d === 6, idx)
        expect(pick.triad, `W${w} D${d}`).toHaveLength(3)
        const slugs = new Set(pick.triad.map((t) => t.problem.slug))
        expect(slugs.size, `W${w} D${d} distinct`).toBe(3)
        if (d === 6) expect(pick.triad[2].role, `W${w} Sun`).toBe('Boss hard')
      }
    }
  })

  it('interleaves a different pattern in Slot 3 on weekdays and serves Speed redo when due', () => {
    const idx = buildSolvedIndex([], [])
    const mon = pickTodayDsa(1, 0, false, idx, new Set(), '2026-12-27')
    expect(mon.triad[2].role).toBe('Stretch')
    expect(mon.triad[2].problem.pattern).not.toBe(mon.triad[0].problem.pattern)

    const slow: ProblemLogRow = {
      id: 'p1', loggedOn: '2026-12-20', difficulty: 'medium', minutes: 45, noAi: true,
      title: 'Course Schedule II', url: 'https://leetcode.com/problems/course-schedule-ii/', createdAt: '2026-12-20T05:00:00Z',
    }
    const withRedo = pickTodayDsa(1, 0, false, idx, new Set(), '2027-01-05', [slow])
    expect(withRedo.triad[2].role).toBe('Speed redo')
    expect(withRedo.triad[2].problem.slug).toBe('course-schedule-ii')
  })

  it('does NOT auto-skip problems solved earlier on AlgoTracker so you can redo them in this run', () => {
    const idx = buildSolvedIndex([], [
      { lcNumber: 560, name: 'Subarray Sum Equals K', url: 'https://leetcode.com/problems/subarray-sum-equals-k/', topic: 'Arrays', difficulty: 'Medium', solvedAt: '2026-10-01T05:00:00Z' },
    ])
    const pick = pickTodayDsa(1, 0, false, idx, new Set(), '2026-12-27', [])
    expect(pick.alreadyCleared).toEqual([])
    expect(pick.triad[0].problem.lcNumber).toBe(560) // kept for redo!
    expect(pick.blind).toBe(false)
    // Only a problem logged in THIS Escape Velocity run auto-skips on a later day
    const loggedPriorDay: ProblemLogRow[] = [
      { id: 'r1', loggedOn: '2026-12-26', difficulty: 'medium', minutes: 20, noAi: true, title: 'Subarray Sum Equals K', url: 'https://leetcode.com/problems/subarray-sum-equals-k/', createdAt: '2026-12-26T05:00:00Z' },
    ]
    const afterRun = pickTodayDsa(1, 0, false, idx, new Set(), '2026-12-27', loggedPriorDay)
    expect(afterRun.alreadyCleared.map((p) => p.lcNumber)).toEqual([560])
    expect(afterRun.triad[0].problem.lcNumber).not.toBe(560)
  })

  it('respects Swap, enables blind mode in Weeks 11–13, and computes Daily 3 progress', () => {
    const idx = buildSolvedIndex([], [])
    const swapped = pickTodayDsa(1, 0, false, idx, new Set(['subarray-sum-equals-k']), '2026-12-27')
    expect(swapped.triad[0].problem.slug).not.toBe('subarray-sum-equals-k')
    expect(pickTodayDsa(11, 0, false, idx, new Set(), '2027-03-07').blind).toBe(true)

    const p0 = dailyTriadProgress('2026-12-27', [], swapped.triad, idx)
    expect(p0).toEqual({ done: 0, solvedTodayTotal: 0, target: 3 })
    const logged: ProblemLogRow[] = [
      { id: '1', loggedOn: '2026-12-27', difficulty: 'medium', minutes: 20, noAi: true, title: 'A', url: null, createdAt: '' },
      { id: '2', loggedOn: '2026-12-27', difficulty: 'medium', minutes: 22, noAi: true, title: 'B', url: null, createdAt: '' },
    ]
    expect(dailyTriadProgress('2026-12-27', logged, swapped.triad, idx).done).toBe(2)
  })

  it('coldestPatterns pushes advanced patterns ahead of Arrays when tied at 0%', () => {
    const idx = buildSolvedIndex([], [])
    const cold = coldestPatterns(idx, 3).map((m) => m.pattern.id)
    expect(cold).toEqual(['dp-foundations', 'dp-advanced', 'graphs-traversal'])
    expect(patternMastery(idx, true).reduce((n, m) => n + m.total, 0)).toBe(DSA_PROBLEMS.length)
  })
})

describe('mergeProblems + autoDone with LeetCode recent ACs', () => {
  it('deduplicates AlgoTracker, LeetCode, and manual logs by slug and auto-ticks tasks', () => {
    const ts = Math.floor(Date.parse('2026-12-27T04:30:00Z') / 1000)
    const manual: ProblemLogRow[] = [
      { id: 'm1', loggedOn: '2026-12-27', difficulty: 'medium', minutes: 20, noAi: true, title: 'Subarray Sum Equals K', url: 'https://leetcode.com/problems/subarray-sum-equals-k/', createdAt: '2026-12-27T05:00:00Z' },
    ]
    const merged = mergeProblems(
      manual,
      [{ lcNumber: 560, name: 'Subarray Sum Equals K', url: 'https://leetcode.com/problems/subarray-sum-equals-k/', difficulty: 'Medium', solvedAt: '2026-12-27T04:00:00Z' }],
      [
        { title: 'Subarray Sum Equals K', titleSlug: 'subarray-sum-equals-k', timestamp: ts },
        { title: 'Longest Substring Without Repeating Characters', titleSlug: 'longest-substring-without-repeating-characters', timestamp: ts + 60 },
      ],
    )
    expect(merged).toHaveLength(2) // 560 deduplicated across all 3 sources
    expect(autoDone(plan.tasks, merged, plan.config.startDate, plan.config.lightDays).has('w01-01')).toBe(true)
  })
})

describe('14-day speed redo queue', () => {
  it('surfaces problems logged >30m or with AI after 14 days, and clears once re-solved cleanly', () => {
    const slow: ProblemLogRow = {
      id: 'p1', loggedOn: '2026-12-27', difficulty: 'medium', minutes: 42, noAi: true,
      title: 'Course Schedule II', url: 'https://leetcode.com/problems/course-schedule-ii/', createdAt: '2026-12-27T05:00:00Z',
    }
    expect(dsaRedosDue([slow], '2027-01-09')).toEqual([])
    expect(dsaRedosDue([slow], '2027-01-10')).toHaveLength(1)
    const clean: ProblemLogRow = {
      id: 'p2', loggedOn: '2027-01-10', difficulty: 'medium', minutes: 21, noAi: true,
      title: 'Course Schedule II', url: 'https://leetcode.com/problems/course-schedule-ii/', createdAt: '2027-01-10T05:00:00Z',
    }
    expect(dsaRedosDue([slow, clean], '2027-01-11')).toEqual([])
  })
})
