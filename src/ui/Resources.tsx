// Study links: docs, videos and repos, free ones first. Premium rows stay visible: they say where the paid answer lives.
import type { ResourceRow } from '../../shared/plan-types'
import { Disclosure } from './Disclosure'
import { Icon } from './Icon'

const KIND_ICON = { video: 'play', doc: 'book', repo: 'link' } as const
const KIND_WORD = { video: 'Video', doc: 'Doc', repo: 'Code' } as const

export function ResourceList({ items }: { items: ResourceRow[] }) {
  return (
    <ul class="reslist">
      {items.map((r) => (
        <li key={r.url + r.title} data-access={r.access}>
          <span class="reslist__kind" title={KIND_WORD[r.kind]}><Icon name={KIND_ICON[r.kind]} label={KIND_WORD[r.kind]} /></span>
          <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a>
          <span class="small muted"> · {r.source}{r.minutes ? ` · ${r.minutes} min` : ''}</span>
          {r.access === 'partial' ? <span class="chip reslist__tag">intro free</span> : null}
          {r.access === 'premium' ? <span class="chip reslist__tag"><Icon name="lock" /> Premium</span> : null}
        </li>
      ))}
    </ul>
  )
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)

/** "Study" under a task: calm, single starting point instead of an intimidating total runtime. */
export function StudyPanel({ items, design = false }: { items: ResourceRow[] | undefined; design?: boolean }) {
  if (!items?.length) return null
  const first = items[0]
  const more = items.length - 1
  const label = design
    ? <>Study references <span class="muted small">· open only after cold attempt</span></>
    : (
      <>
        Start here <span class="muted small">· {clip(first.title, 42)}{first.minutes ? ` (${first.minutes} min)` : ''}{more > 0 ? ` · +${more} more` : ''}</span>
      </>
    )
  return (
    <Disclosure class="study" testId="study" title={label}>
      <ResourceList items={items} />
      <p class="small muted" style="margin:0.4rem 0 0">{design ? 'Watch only after your own 45-minute cold attempt.' : 'Start with the first item, answer the why-question yourself, then skim the rest only if needed.'}</p>
    </Disclosure>
  )
}
