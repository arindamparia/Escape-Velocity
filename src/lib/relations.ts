// Pure bidirectional relations between designs, papers, weeks, and AI-era tools.
import type { DesignFull, PageChunks, PaperRow } from '../../shared/plan-types'
import { paperSlug } from './paperHabit'

const AI_PATTERN = /agentic|ai-|llm-|rag|chatgpt|research-agent|pr-reviewer|fraud|inference/

export function isAiDesignId(id?: string, name?: string): boolean {
  return AI_PATTERN.test(`${id ?? ''} ${name ?? ''}`.toLowerCase())
}

export function paperAnchorId(p: PaperRow): string {
  return p.taskId || `paper-${paperSlug(p.title).slice(0, 48)}`
}

export function paperNoteRef(p: PaperRow): string {
  if (p.taskId) return `paper:${p.taskId}`
  return `paper:shelf-${paperSlug(p.title)}`.slice(0, 80)
}

const PAPER_EXTRA_DESIGNS: [RegExp, string[]][] = [
  [/retrieval-augmented|lost in the middle/i, ['chatgpt', 'enterprise-hybrid-rag']],
  [/react:|building effective agents|llm-as-a-judge/i, ['chatgpt', 'agentic-checkout-gateway']],
  [/choose boring technology/i, ['payment-system', 'wallet-with-a-double-entry-ledger']],
  [/idempotent apis/i, ['payment-system', 'payment-gateway-like-razorpay']],
  [/timeouts, retries, and backoff/i, ['flash-sale']],
  [/how complex systems fail/i, ['payment-system']],
  [/ansi sql isolation/i, ['wallet-with-a-double-entry-ledger', 'payment-system']],
  [/tail at scale/i, ['chatgpt', 'fb-news-feed']],
  [/zanzibar/i, ['distributed-auth-zanzibar', 'enterprise-hybrid-rag']],
]

export function papersForDesign(design: { id: string; name: string; week: string } | undefined, papers: PaperRow[]): PaperRow[] {
  if (!design) return []
  const w = Number(design.week)
  const isAi = isAiDesignId(design.id, design.name)
  const seen = new Set<string>()
  const out: PaperRow[] = []
  const push = (p: PaperRow) => {
    const k = p.taskId || p.title
    if (!seen.has(k)) { seen.add(k); out.push(p) }
  }
  if (Number.isFinite(w) && w > 0) {
    for (const p of papers) if (p.week === w) push(p)
  }
  if (isAi) {
    for (const p of papers) {
      if (/vllm|retrieval-augmented|lost in the middle|react:|effective agents|llm-as-a-judge/i.test(p.title)) push(p)
    }
  }
  for (const [re, ids] of PAPER_EXTRA_DESIGNS) {
    if (ids.includes(design.id)) {
      for (const p of papers) if (re.test(p.title)) push(p)
    }
  }
  return out.slice(0, 4)
}

export function designsForPaper(paper: PaperRow, allDesigns: DesignFull[]): DesignFull[] {
  const byId = new Map(allDesigns.map((d) => [d.id, d]))
  const seen = new Set<string>()
  const out: DesignFull[] = []
  const push = (d: DesignFull | undefined) => {
    if (d && !seen.has(d.id)) { seen.add(d.id); out.push(d) }
  }
  for (const d of allDesigns) if (Number(d.week) === paper.week) push(d)
  for (const [re, ids] of PAPER_EXTRA_DESIGNS) {
    if (re.test(paper.title)) for (const id of ids) push(byId.get(id))
  }
  return out.slice(0, 3)
}

export function weekPaper(week: number, lib: PageChunks['library'] | null | undefined): PaperRow | undefined {
  if (!lib) return undefined
  const all = [...lib.papers.schedule, ...lib.papers.shelf]
  return (
    lib.papers.schedule.find((x) => x.week === week) ??
    lib.papers.shelf.find((x) => x.week === week) ??
    all.find((x) => x.title === 'How Complex Systems Fail') ??
    lib.papers.shelf.find((x) => x.week <= week) ??
    all[0]
  )
}
