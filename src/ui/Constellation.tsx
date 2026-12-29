// Canvas 2D constellation. Stars are the week's tasks; ticked tasks light up; lit stars are joined by Kruskal's
// minimum spanning tree. Light on the CPU: DPR capped at 2, animation paused when hidden, still in Paper and with
// reduced motion. Animation is time-based, so it looks the same at 60, 120 and 144 Hz.
import { useEffect, useMemo, useRef } from 'preact/hooks'
import { plan } from '../lib/plan'
import { engine } from '../lib/app'
import { weekPoints, weekTarget } from '../lib/points'
import { CONSTELLATION_NAMES, litEdges, starsForWeek } from '../lib/sky'
import { constellationLit } from '../lib/today'

interface Colors { text: string; muted: string; accent: string; line: string; pencil: string; paper: boolean; light: boolean; still: boolean }

function readColors(): Colors {
  const root = document.documentElement
  const cs = getComputedStyle(root)
  const theme = root.getAttribute('data-theme')
  return {
    text: cs.getPropertyValue('--text').trim(),
    muted: cs.getPropertyValue('--text-muted').trim(),
    accent: cs.getPropertyValue('--accent').trim(),
    line: cs.getPropertyValue('--line').trim(),
    pencil: cs.getPropertyValue('--pencil-mark').trim() || cs.getPropertyValue('--accent').trim(),
    paper: theme === 'paper',
    light: theme === 'light',
    still: root.hasAttribute('data-still'),
  }
}

export function Constellation({ week, compact = false }: { week: number; compact?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const prevLitRef = useRef<Set<string> | null>(null)
  const prevWeekRef = useRef<number>(week)
  const tasks = useMemo(() => plan.tasks.filter((t) => t.week === week), [week])
  const stars = useMemo(() => starsForWeek(week, tasks), [week, tasks])
  const done = engine.doneSet.value
  const lit = useMemo(() => new Set(tasks.filter((t) => done.has(t.id)).map((t) => t.id)), [tasks, done])
  const edges = useMemo(() => litEdges(stars, lit), [stars, lit])
  const complete = constellationLit(week, done)
  const pts = weekPoints(plan.tasks, done, week)
  const target = weekTarget(week, plan.config)
  const name = CONSTELLATION_NAMES[week - 1]
  const label = `${name}, week ${week}: ${lit.size} of ${stars.length} stars lit${target ? `, ${pts} of ${target} points` : ''}${complete ? ', complete' : ''}`

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let colors = readColors()
    let raf = 0
    let last = 0
    let t = 0
    let w = 0
    let h = 0
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

    // Detect newly ticked stars after initial mount so Paper runs a 650ms ignition pulse and stops (0 idle rAF).
    if (prevWeekRef.current !== week) {
      prevWeekRef.current = week
      prevLitRef.current = new Set(lit)
    }
    const newlyLit = new Set<string>()
    if (prevLitRef.current !== null) {
      for (const id of lit) if (!prevLitRef.current.has(id)) newlyLit.add(id)
    }
    prevLitRef.current = new Set(lit)
    let pulseStart: number | null = newlyLit.size > 0 && !colors.still && !reduce ? performance.now() : null
    const PULSE_MS = 650

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = (nowMs: number = performance.now()) => {
      ctx.clearRect(0, 0, w, h)
      const px = (x: number) => x * w
      const py = (y: number) => y * h
      const animate = !colors.paper && !reduce && !colors.still
      const pulse = pulseStart !== null ? Math.min(1, (nowMs - pulseStart) / PULSE_MS) : 1
      const pulsing = pulseStart !== null && pulse < 1

      // printed star-chart corner ticks in Paper (both Living and Still, crisp solid lines)
      if (colors.paper && !compact) {
        const tick = 8
        const pad = 8
        ctx.strokeStyle = colors.muted
        ctx.globalAlpha = 0.55
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(pad, pad + tick); ctx.lineTo(pad, pad); ctx.lineTo(pad + tick, pad)
        ctx.moveTo(w - pad - tick, pad); ctx.lineTo(w - pad, pad); ctx.lineTo(w - pad, pad + tick)
        ctx.moveTo(pad, h - pad - tick); ctx.lineTo(pad, h - pad); ctx.lineTo(pad + tick, h - pad)
        ctx.moveTo(w - pad - tick, h - pad); ctx.lineTo(w - pad, h - pad); ctx.lineTo(w - pad, h - pad - tick)
        ctx.stroke()
        ctx.globalAlpha = 1
      }

      // soft glow when the week's target is met (a bold outline in Paper)
      if (complete) {
        if (colors.paper) {
          ctx.strokeStyle = colors.text
          ctx.lineWidth = 3
          ctx.strokeRect(3, 3, w - 6, h - 6)
        } else {
          const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.65)
          g.addColorStop(0, colors.light ? 'rgba(138,90,18,0.18)' : 'rgba(245,185,66,0.20)')
          g.addColorStop(1, 'rgba(0,0,0,0)')
          ctx.fillStyle = g
          ctx.fillRect(0, 0, w, h)
        }
      }

      // edges between lit stars (minimum spanning tree)
      ctx.strokeStyle = colors.paper ? colors.text : colors.accent
      ctx.globalAlpha = colors.paper ? 0.9 : 0.55
      ctx.lineWidth = colors.paper ? 1.25 : 1.5
      for (const [a, b] of edges) {
        const isNew = pulsing && (newlyLit.has(a.id) || newlyLit.has(b.id))
        const frac = isNew ? 1 - (1 - pulse) * (1 - pulse) : 1
        ctx.beginPath()
        ctx.moveTo(px(a.x), py(a.y))
        ctx.lineTo(px(a.x) + (px(b.x) - px(a.x)) * frac, py(a.y) + (py(b.y) - py(a.y)) * frac)
        ctx.stroke()
      }
      ctx.globalAlpha = 1

      // stars
      for (const s of stars) {
        const on = lit.has(s.id)
        const r = (compact ? 1.6 : 2.6) + Math.min(s.points, 10) * (compact ? 0.18 : 0.3)
        const x = px(s.x)
        const y = py(s.y)
        if (on) {
          const tw = animate ? 0.85 + 0.15 * Math.sin(t / 700 + s.x * 20) : 1
          if (colors.paper && !colors.still) {
            // delicate warm ink halo around lit stars in Living Paper (never in Still Paper)
            ctx.strokeStyle = colors.pencil
            ctx.globalAlpha = 0.28
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.arc(x, y, r + 4.5, 0, Math.PI * 2)
            ctx.stroke()
            ctx.globalAlpha = 1
          }
          ctx.fillStyle = colors.paper ? colors.text : colors.accent
          ctx.beginPath()
          ctx.arc(x, y, r * tw, 0, Math.PI * 2)
          ctx.fill()
          if (!colors.paper) {
            // a small four-point sparkle
            ctx.strokeStyle = colors.accent
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.moveTo(x - r * 2 * tw, y); ctx.lineTo(x + r * 2 * tw, y)
            ctx.moveTo(x, y - r * 2 * tw); ctx.lineTo(x, y + r * 2 * tw)
            ctx.stroke()
          } else {
            ctx.strokeStyle = colors.text
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.arc(x, y, r + 3, 0, Math.PI * 2)
            ctx.stroke()
          }
          if (pulsing && newlyLit.has(s.id)) {
            const ease = 1 - (1 - pulse) * (1 - pulse)
            ctx.strokeStyle = colors.paper ? colors.pencil : colors.accent
            ctx.globalAlpha = (1 - ease) * 0.85
            ctx.lineWidth = 1.8
            ctx.beginPath()
            ctx.arc(x, y, r + 3 + ease * 18, 0, Math.PI * 2)
            ctx.stroke()
            ctx.globalAlpha = 1
          }
        } else {
          // crisp, visible unlit star outline (fixes blank-looking 0/12 card in Paper night)
          ctx.strokeStyle = colors.paper ? colors.text : colors.muted
          ctx.globalAlpha = colors.paper ? 0.52 : 0.72
          ctx.lineWidth = colors.paper ? 1.4 : 1.25
          ctx.beginPath()
          ctx.arc(x, y, Math.max(2.6, r * 0.78), 0, Math.PI * 2)
          ctx.stroke()
          if (colors.paper) {
            ctx.fillStyle = colors.muted
            ctx.globalAlpha = 0.25
            ctx.beginPath()
            ctx.arc(x, y, 1.1, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.globalAlpha = 1
        }
      }
      if (!compact) {
        ctx.fillStyle = colors.muted
        ctx.font = "500 12px 'JBM', ui-monospace, monospace"
        ctx.textBaseline = 'alphabetic'
        ctx.fillText(`${name.toUpperCase()}  ·  ${lit.size}/${stars.length}`, 12, h - 12)
      }
    }

    // a twinkle needs 30 frames a second, not the 144 a gaming monitor offers: skip frames, keep time
    const FRAME_MS = 33
    const frame = (now: number) => {
      raf = 0
      if (document.hidden) return // paused when the tab is hidden
      const dt = now - last
      if (dt >= FRAME_MS - 1) {
        last = now
        t += Math.min(dt, 100)
        draw(now)
      }
      const pulsing = pulseStart !== null && now - pulseStart < PULSE_MS
      if (pulsing) {
        raf = requestAnimationFrame(frame)
      } else {
        pulseStart = null
        if (!colors.paper && !colors.still && !reduce && lit.size > 0) raf = requestAnimationFrame(frame)
      }
    }

    const start = () => {
      resize()
      draw(performance.now())
      const needsAnim = (!colors.paper && !colors.still && !reduce && lit.size > 0) || (pulseStart !== null && !colors.still && !reduce)
      if (needsAnim && !raf) { last = performance.now(); raf = requestAnimationFrame(frame) }
    }
    const onVisible = () => { if (!document.hidden) start() }
    const mo = new MutationObserver(() => { colors = readColors(); start() })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-tone', 'data-still'] })
    const ro = new ResizeObserver(() => start())
    ro.observe(canvas)
    document.addEventListener('visibilitychange', onVisible)
    start()
    return () => {
      cancelAnimationFrame(raf)
      mo.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [stars, lit, edges, complete, compact, name, week])

  return <canvas ref={ref} class="sky" role="img" aria-label={label} style={compact ? 'aspect-ratio: 4 / 3' : undefined} />
}

export default Constellation
