import { describe, expect, it } from 'vitest'
import { designSourceBadge, HI_COURSE_BY_DESIGN, primaryHiUrl } from '../../src/lib/hiCourse'
import { plan } from '../../src/lib/plan'

describe('hiCourse mapping', () => {
  it('references only valid design IDs in the compiled plan', () => {
    const ids = new Set(plan.designs.map((d) => d.id))
    const mapped = Object.keys(HI_COURSE_BY_DESIGN)
    expect(mapped.length).toBeGreaterThanOrEqual(16)
    for (const id of mapped) {
      expect(ids.has(id), `missing design id: ${id}`).toBe(true)
      expect(HI_COURSE_BY_DESIGN[id].courseUrl).toMatch(/^https:\/\/www\.hellointerview\.com\/learn\/courses\/system-design\//)
    }
  })

  it('formats source badges and primary URLs cleanly without free/premium clutter', () => {
    expect(designSourceBadge({ id: 'bitly', access: 'free' })).toBe('HI Unit 04')
    expect(designSourceBadge({ id: 'payment-system', access: 'premium' })).toBe('HI Unit 08')
    expect(designSourceBadge({ id: 'chatgpt', access: 'premium' })).toBe('Hello Interview')
    expect(designSourceBadge({ id: 'upi-payment-flow', access: 'derive' })).toBe('Derive yourself')
    expect(primaryHiUrl({ id: 'bitly', link: 'https://example.com' })).toContain('/practice/scaling-reads/bitly')
    expect(primaryHiUrl({ id: 'upi-payment-flow' })).toBeNull()
  })
})
