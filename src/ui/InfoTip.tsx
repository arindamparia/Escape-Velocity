// Accessible inline "i" info popover for progressive disclosure on technical metrics & controls.
// Only one popover is open at a time (shared signal); rendered via portal to document.body so ancestor
// animations or .evidence styles can never clip or trap fixed positioning.
import { signal } from '@preact/signals'
import { createPortal } from 'preact/compat'
import { useEffect, useRef, useState } from 'preact/hooks'

const openTipId = signal<string | null>(null)
let nextTipSeq = 1

export interface InfoTipProps {
  id?: string
  title: string
  summary: string
  formula?: string
  rule?: string
  align?: 'auto' | 'left' | 'right'
}

export function InfoTip({ id, title, summary, formula, rule }: InfoTipProps) {
  const autoIdRef = useRef<string | null>(null)
  if (!autoIdRef.current) autoIdRef.current = `infotip-${nextTipSeq++}`
  const tipId = id ?? autoIdRef.current
  const panelId = `${tipId}-panel`

  const open = openTipId.value === tipId
  const wrapRef = useRef<HTMLSpanElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number }>({ top: 12, left: 12 })

  useEffect(() => {
    if (!open) return

    const place = () => {
      const btn = btnRef.current
      if (!btn || typeof window === 'undefined') return
      const r = btn.getBoundingClientRect()
      const vw = window.innerWidth
      const vh = window.innerHeight
      const popWidth = Math.min(320, vw - 24)
      const left = Math.max(12, Math.min(vw - popWidth - 12, r.left + r.width / 2 - popWidth / 2))
      if (vh - r.bottom < 220 && r.top > 220) {
        setPos({ bottom: Math.max(12, vh - r.top + 8), left })
      } else {
        setPos({ top: Math.max(12, r.bottom + 8), left })
      }
    }

    place()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        openTipId.value = null
        btnRef.current?.focus()
      }
    }
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (!wrapRef.current?.contains(target) && !popRef.current?.contains(target)) {
        openTipId.value = null
      }
    }
    window.addEventListener('scroll', place, { passive: true, capture: true })
    window.addEventListener('resize', place, { passive: true })
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  const toggle = (e: Event) => {
    e.stopPropagation()
    openTipId.value = open ? null : tipId
  }

  const close = (e: Event) => {
    e.stopPropagation()
    openTipId.value = null
    btnRef.current?.focus()
  }

  const styleStr = pos.bottom !== undefined
    ? `bottom:${pos.bottom}px;left:${pos.left}px`
    : `top:${pos.top ?? 12}px;left:${pos.left}px`

  const popoverEl = open ? (
    <div
      ref={popRef}
      id={panelId}
      role="region"
      aria-label={title}
      class="info-tip__pop"
      style={styleStr}
    >
      <div class="info-tip__head">
        <strong>{title}</strong>
        <button
          type="button"
          class="info-tip__close"
          aria-label={`Close ${title} info`}
          onClick={close}
        >
          ×
        </button>
      </div>
      <p class="small m0">{summary}</p>
      {formula ? <div class="info-tip__formula mono small">{formula}</div> : null}
      {rule ? <p class="info-tip__rule small m0"><strong>Rule of thumb:</strong> {rule}</p> : null}
    </div>
  ) : null

  return (
    <span class="info-tip" ref={wrapRef}>
      <button
        ref={btnRef}
        type="button"
        class="info-tip__btn"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`About ${title}`}
        onClick={toggle}
      >
        <span aria-hidden="true">i</span>
      </button>
      {popoverEl ? (typeof document !== 'undefined' ? createPortal(popoverEl, document.body) : popoverEl) : null}
    </span>
  )
}
