import { describe, expect, it } from 'vitest'
import { BUG_HUNTS, LLD_CATALOG } from '../../src/lib/lldDrills'

describe('LLD runner and Bug-Hunt drills', () => {
  it('ships all 11 real India fintech machine-coding problems with minute-50 curveballs', () => {
    expect(LLD_CATALOG).toHaveLength(11)
    const ids = new Set<string>()
    for (const p of LLD_CATALOG) {
      expect(ids.has(p.id)).toBe(false)
      ids.add(p.id)
      expect(p.requirements.length).toBeGreaterThanOrEqual(3)
      expect(p.curveball50m.length).toBeGreaterThan(20)
      expect(p.checklist.length).toBe(6)
    }
  })

  it('ships 8 realistic AI-era code review / bug-hunt drills', () => {
    expect(BUG_HUNTS).toHaveLength(8)
    const ids = new Set<string>()
    for (const b of BUG_HUNTS) {
      expect(ids.has(b.id)).toBe(false)
      ids.add(b.id)
      expect(b.snippet.length).toBeGreaterThan(40)
      expect(b.bugs.length).toBeGreaterThanOrEqual(2)
      expect(b.fix.length).toBeGreaterThan(20)
    }
  })
})
