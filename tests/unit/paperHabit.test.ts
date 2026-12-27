// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { getPasses, paperKey, paperPasses, togglePass, totalPassesCompleted } from '../../src/lib/paperHabit'

describe('paperHabit (3-pass daily reading tracker)', () => {
  beforeEach(() => {
    localStorage.clear()
    paperPasses.value = {}
  })

  it('uses taskId when present, otherwise a stable shelf slug', () => {
    expect(paperKey({ taskId: 'w06-16', title: 'Spanner' })).toBe('w06-16')
    expect(paperKey({ taskId: '', title: 'How Complex Systems Fail' })).toBe('shelf-how-complex-systems-fail')
  })

  it('toggles passes and counts completed papers', () => {
    const k = 'shelf-how-complex-systems-fail'
    expect(getPasses(k)).toEqual({ p1: false, p2: false, p3: false, count: 0 })
    togglePass(k, 'p1', '2026-12-28')
    expect(getPasses(k)).toEqual({ p1: true, p2: false, p3: false, count: 1 })
    expect(totalPassesCompleted()).toEqual({ papersFinished: 0, passesDone: 1 })
    togglePass(k, 'p2', '2026-12-29')
    togglePass(k, 'p3', '2026-12-30')
    expect(getPasses(k)).toEqual({ p1: true, p2: true, p3: true, count: 3 })
    expect(totalPassesCompleted()).toEqual({ papersFinished: 1, passesDone: 3 })
    togglePass(k, 'p2', '2026-12-30')
    expect(getPasses(k).count).toBe(2)
    expect(totalPassesCompleted()).toEqual({ papersFinished: 0, passesDone: 2 })
  })
})
