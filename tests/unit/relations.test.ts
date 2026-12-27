import { describe, expect, it } from 'vitest'
import library from '../../src/generated/pages/library.json'
import type { PageChunks } from '../../shared/plan-types'
import { designsForPaper, isAiDesignId, papersForDesign, weekPaper } from '../../src/lib/relations'

const lib = library as PageChunks['library']
const allPapers = [...lib.papers.schedule, ...lib.papers.shelf]
const allDesigns = lib.groups.flatMap((g) => g.designs)

describe('relations between weeks, designs, and papers', () => {
  it('covers every single week 1–13 with at least one primary-source paper', () => {
    for (let w = 1; w <= 13; w++) {
      const hit = allPapers.filter((p) => p.week === w)
      expect(hit.length, `week ${w} has no paper`).toBeGreaterThan(0)
      expect(weekPaper(w, lib)?.week, `weekPaper(${w})`).toBe(w)
    }
  })

  it('matches AI designs to AI-era papers and flags them for the AI & Inference Lab', () => {
    expect(isAiDesignId('chatgpt', 'ChatGPT')).toBe(true)
    expect(isAiDesignId('bitly', 'Bitly')).toBe(false)
    const chat = allDesigns.find((d) => d.id === 'chatgpt')
    expect(chat).toBeDefined()
    const matched = papersForDesign(chat, allPapers).map((p) => p.title)
    expect(matched.some((t) => /vLLM/i.test(t))).toBe(true)
    expect(matched.some((t) => /Lost in the Middle|Tail at Scale/i.test(t))).toBe(true)
  })

  it('links decision-making and database papers back to their paired designs', () => {
    const ansi = allPapers.find((p) => /ANSI SQL Isolation/i.test(p.title))!
    expect(ansi).toBeDefined()
    expect(designsForPaper(ansi, allDesigns).map((d) => d.id)).toContain('payment-system')

    const boring = allPapers.find((p) => /Choose Boring Technology/i.test(p.title))!
    expect(boring).toBeDefined()
    expect(designsForPaper(boring, allDesigns).map((d) => d.id)).toContain('payment-system')
  })
})
