import { useEffect, useRef, useState } from 'preact/hooks'
import {
  bloomProbeIndices, estimateWebCloudCost, human,
  type AiEnvelopeResult, type BottleneckAnalysis, type EnvelopeResult,
  type HealthState, type QueueTailResult, type StorageRingResult,
} from '../lib/envelope'
import { InfoTip } from '../ui/InfoTip'

function prefersStill(): boolean {
  if (typeof document === 'undefined') return true
  if (document.documentElement.hasAttribute('data-still')) return true
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Smooth 220ms numeric counter for KPI figures; instant in Still e-ink or reduced-motion mode. */
export function useAnimatedValue(target: number, durationMs = 220): number {
  const [display, setDisplay] = useState(target)
  const prevRef = useRef(target)

  useEffect(() => {
    const from = prevRef.current
    prevRef.current = target
    if (prefersStill() || !Number.isFinite(target) || !Number.isFinite(from) || from === target) {
      setDisplay(target)
      return
    }
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(from + (target - from) * eased)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, durationMs])

  return display
}

function flowDuration(rps: number): string {
  if (rps <= 50) return '2.4s'
  if (rps <= 500) return '1.6s'
  if (rps <= 5_000) return '1.05s'
  if (rps <= 25_000) return '0.68s'
  return '0.38s'
}

function compactRate(rps: number): string {
  return human(rps, 'rps').replace(' req/s', '/s')
}

function compactPct(pct: number, suffix: string): string {
  if (pct >= 1000) return `${(pct / 100).toFixed(1)}× cap`
  return `${Math.round(pct)}% ${suffix}`
}

// ---------------------------------------------------------------- Tab 1: Web Scale Pipeline SVG (Zero Overlap)

type NodeId = 'edge' | 'app' | 'cache' | 'dbRead' | 'dbWrite' | 'storage'

const BN_NODE_MAP: Record<BottleneckAnalysis['firstBottleneck']['component'], NodeId> = {
  'Network NIC': 'edge',
  Cache: 'cache',
  'DB Reads': 'dbRead',
  'DB Writes': 'dbWrite',
  Storage: 'storage',
  None: 'edge',
}

function NodeBadge({ x, y, text, health }: { x: number; y: number; text: string; health: HealthState }) {
  const w = Math.max(54, text.length * 6.4 + 14)
  return (
    <g class="env-node__badge" data-health={health} transform={`translate(${x - w}, ${y})`}>
      <rect width={w} height={17} rx="8.5" class="env-node__badge-bg" />
      <text x={w / 2} y={11.8} text-anchor="middle" class="env-node__badge-txt">{text}</text>
    </g>
  )
}

function NodeBox({
  id, x, y, w, h, title, value, sub, health, pct, selected, isBottleneck, onSelect,
}: {
  id: NodeId
  x: number
  y: number
  w: number
  h: number
  title: string
  value: string
  sub: string
  health: HealthState
  pct?: number
  selected: boolean
  isBottleneck: boolean
  onSelect: (id: NodeId) => void
}) {
  const barW = Math.min(100, Math.max(pct === undefined ? 0 : 4, pct ?? 0))
  const badgeText = isBottleneck && health !== 'ok' ? (health === 'hot' ? 'BOTTLENECK' : 'WATCH') : null
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onSelect(id)
    }
  }
  return (
    <g
      class="env-node env-node--interactive"
      data-health={health}
      data-selected={selected ? '1' : '0'}
      data-bottleneck={isBottleneck && health !== 'ok' ? '1' : '0'}
      role="button"
      tabIndex={0}
      aria-label={`${title}: ${value}, ${sub}. Click to inspect formula.`}
      aria-pressed={selected}
      onClick={() => onSelect(id)}
      onKeyDown={onKeyDown}
    >
      <rect x={x} y={y} width={w} height={h} rx="8" class="env-node__box" />
      <text x={x + 12} y={y + 24} class="env-node__title">{title}</text>
      <text x={x + 12} y={y + 49} class="env-node__val">{value}</text>
      <text x={x + 12} y={y + 68} class="env-node__sub">{sub}</text>
      {pct !== undefined ? (
        <>
          <rect x={x + 12} y={y + h - 15} width={w - 24} height="5" rx="2.5" class="env-node__track" />
          <rect x={x + 12} y={y + h - 15} width={((w - 24) * barW) / 100} height="5" rx="2.5" class="env-node__fill" data-health={health} />
        </>
      ) : null}
      {badgeText ? <NodeBadge x={x + w - 8} y={y - 10} text={badgeText} health={health} /> : null}
    </g>
  )
}

export function WebFlowCanvas({
  result,
  analysis,
  cacheHitPct,
  cacheOutage = false,
}: {
  result: EnvelopeResult
  analysis: BottleneckAnalysis
  cacheHitPct: number
  cacheOutage?: boolean
}) {
  const bn = analysis.firstBottleneck
  const bnNodeId = BN_NODE_MAP[bn.component]
  const [selectedId, setSelectedId] = useState<NodeId>(bnNodeId)

  // Keep default selection synced when bottleneck switches dramatically if user didn't pick a non-bn node? Better: keep user's pick cleanly.
  useEffect(() => {
    setSelectedId(bnNodeId)
  }, [bn.component])

  const durEdge = flowDuration(result.peakRps)
  const durRead = flowDuration(analysis.readPeakRps)
  const durMiss = flowDuration(analysis.dbReadPeakRps)
  const durWrite = flowDuration(analysis.writePeakRps)
  const effectiveHit = Math.round(cacheHitPct)
  const missPct = Math.max(0, 100 - effectiveHit)

  const appPct = Math.min(100, (result.peakRps / (analysis.appServers * 2000)) * 100)
  const storagePct = (analysis.indexedTotalBytes / 4e12) * 100

  const inspectorMap: Record<NodeId, { name: string; formula: string; assumption: string; lever: string; health: HealthState }> = {
    edge: {
      name: 'Users / Edge (10 Gbps NIC)',
      formula: `${human(result.bandwidthOutPeakBytesPerSec, 'bytes/s')} ÷ 1.25 GB/s = ${analysis.nicLoadPct.toFixed(0)}% of 1 NIC`,
      assumption: '10 Gbps NIC ≈ 1.25 GB/s usable egress',
      lever: 'Offload static & hot reads to a CDN / edge cache and serve blobs via presigned URLs.',
      health: analysis.nicHealth,
    },
    app: {
      name: 'App Fleet (Stateless API)',
      formula: `ceil(${compactRate(result.peakRps)} ÷ 2K/s per node) = ${analysis.appServers} node${analysis.appServers === 1 ? '' : 's'}`,
      assumption: '~2,000 req/s per stateless container / VM',
      lever: 'Horizontally autoscale behind an L7 load balancer; keep sessions out of process memory.',
      health: analysis.appHealth,
    },
    cache: {
      name: 'Redis Cache (Read Layer)',
      formula: `${compactRate(analysis.readPeakRps)} × ${effectiveHit}% hit = ${compactRate(analysis.cachePeakRps)} (${analysis.cacheLoadPct.toFixed(0)}% of 1 shard)`,
      assumption: '1 Redis shard ≈ 100K simple ops/s',
      lever: cacheOutage ? 'Cache outage active! Every read hits Postgres directly.' : 'Shard via Redis Cluster, add L1 in-process cache for hot keys, and guard stampedes with XFetch.',
      health: analysis.cacheHealth,
    },
    dbRead: {
      name: 'DB Reads (Postgres)',
      formula: `${compactRate(analysis.readPeakRps)} × ${missPct}% miss = ${compactRate(analysis.dbReadPeakRps)} (${analysis.dbReadLoadPct.toFixed(0)}% of 1 PG)`,
      assumption: '1 tuned Postgres node ≈ 15K simple reads/s',
      lever: 'Raise cache hit ratio, add covering indexes, or scale out read replicas (watch replica lag).',
      health: analysis.dbReadHealth,
    },
    dbWrite: {
      name: 'DB Writes (Primary)',
      formula: `${compactRate(analysis.writePeakRps)} ÷ 5K/s primary ceiling = ${analysis.dbWriteLoadPct.toFixed(0)}%`,
      assumption: '1 Postgres primary ≈ 5K durable writes/s',
      lever: 'Batch async writes through Kafka, shard by entity/tenant key, or move logs to an LSM store.',
      health: analysis.dbWriteHealth,
    },
    storage: {
      name: 'Storage (NVMe + 3× Replicas)',
      formula: `${human(result.storageRetainedBytes, 'bytes')} × 3 replicas × 1.2 indexes = ${human(analysis.indexedTotalBytes, 'bytes')}`,
      assumption: '4 TB usable NVMe per storage node',
      lever: 'Partition by time, compress cold records, and tier old data to S3 object storage.',
      health: analysis.storageHealth,
    },
  }

  const activeInfo = inspectorMap[selectedId]
  const rawBytes = result.storageRetainedBytes
  const replExtra = Math.max(0, analysis.replicatedBytes - rawBytes)
  const idxExtra = Math.max(0, analysis.indexedTotalBytes - analysis.replicatedBytes)
  const totalBytes = Math.max(1, analysis.indexedTotalBytes)
  const storageIsBn = bnNodeId === 'storage' && analysis.storageHealth !== 'ok'
  const cost = estimateWebCloudCost(result, analysis)
  const costDenom = Math.max(1, cost.totalMonthlyUsd)
  const fmtUsd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`

  return (
    <div class="stack env-visual-stack">
      <div class="env-diag" data-health={bn.severity} role="status">
        <div class="env-diag__badge">
          {cacheOutage ? 'Chaos · No Cache' : bn.severity === 'hot' ? 'Bottleneck' : bn.severity === 'warn' ? 'Watch closely' : 'Healthy fit'}
        </div>
        <div class="env-diag__body">
          <strong>{bn.component === 'None' ? bn.headline : `${bn.component}: ${bn.headline}`}</strong>
          <p class="small muted m0">{bn.advice}</p>
        </div>
      </div>

      <div class="card env-canvas-card">
        <div class="row row--between" style="margin-bottom:0.55rem;flex-wrap:wrap;gap:0.4rem">
          <span class="row" style="gap:0.4rem;align-items:center">
            <strong class="small">Live request flow</strong>
            <InfoTip
              title="Live request flow"
              summary="Visualizes how peak traffic splits into separate Read and Write lanes. Click any box to inspect its exact load formula and capacity assumption."
              formula="Read Peak → Redis (hit%) → DB Reads (miss%) | Write Peak → DB Writes"
              rule="Packet animation speed reflects peak RPS on each lane. In Still e-ink mode, animations pause automatically."
            />
            <span class="small muted">· click any box to inspect</span>
          </span>
          <span class="small muted mono">
            {cacheOutage ? '0% cache (outage)' : `${effectiveHit}% cache hit`} · 3× replication
          </span>
        </div>

        <div class="env-canvas-scroll">
          <svg
            viewBox="0 0 936 278"
            class="env-svg env-svg--flow"
            role="img"
            aria-label={`Architecture flow from Users to App Fleet, branching into Read lane (Redis Cache then DB Reads) and Write lane (DB Writes), converging into Storage. First bottleneck: ${bn.component}`}
          >
            <defs>
              <marker id="env-arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="var(--text-muted)" />
              </marker>
            </defs>

            {/* Edge -> App */}
            <path d="M160 140 L204 140" class="env-pipe" marker-end="url(#env-arr)" />
            <path d="M160 140 L204 140" class="env-packet" style={`--env-dur:${durEdge}`} />

            {/* App -> Redis (Read Lane) */}
            <path d="M354 114 L368 114 Q378 114 378 104 L378 86 Q378 76 388 76 L410 76" class="env-pipe" fill="none" marker-end="url(#env-arr)" />
            {analysis.readPeakRps > 0 ? (
              <path d="M354 114 L368 114 Q378 114 378 104 L378 86 Q378 76 388 76 L410 76" class="env-packet" fill="none" style={`--env-dur:${durRead}`} />
            ) : null}
            <text x="383" y="65" text-anchor="middle" class="env-wire-label">Reads</text>

            {/* Redis -> DB Reads (Cache miss) */}
            <path d="M562 76 L626 76" class="env-pipe" marker-end="url(#env-arr)" />
            {analysis.dbReadPeakRps > 0 ? (
              <path d="M562 76 L626 76" class="env-packet" style={`--env-dur:${durMiss}`} />
            ) : null}
            <text x="595" y="64" text-anchor="middle" class="env-wire-label">{missPct}% miss</text>

            {/* App -> DB Writes (Write Lane branches from App Fleet, NOT Redis) */}
            <path d="M280 192 L280 202 Q280 214 292 214 L626 214" class="env-pipe" fill="none" marker-end="url(#env-arr)" />
            {analysis.writePeakRps > 0 ? (
              <path d="M280 192 L280 202 Q280 214 292 214 L626 214" class="env-packet" fill="none" style={`--env-dur:${durWrite}`} />
            ) : null}
            <rect x="422" y="198" width="60" height="16" rx="4" class="env-wire-pill" />
            <text x="452" y="209.5" text-anchor="middle" class="env-wire-label">Writes</text>

            {/* DB Reads -> Storage cylinder */}
            <path d="M778 76 L794 76 Q806 76 806 88 L806 132 Q806 144 816 144 L820 144" class="env-pipe" fill="none" marker-end="url(#env-arr)" />
            {/* DB Writes -> Storage cylinder */}
            <path d="M778 206 L794 206 Q806 206 806 194 L806 176 Q806 166 816 166 L820 166" class="env-pipe" fill="none" marker-end="url(#env-arr)" />

            {/* Nodes */}
            <NodeBox
              id="edge" x={14} y={88} w={146} h={104}
              title="Users / Edge"
              value={compactRate(result.peakRps)}
              sub={human(result.bandwidthOutPeakBytesPerSec, 'bytes/s')}
              health={analysis.nicHealth} pct={analysis.nicLoadPct}
              selected={selectedId === 'edge'} isBottleneck={bnNodeId === 'edge'} onSelect={setSelectedId}
            />
            <NodeBox
              id="app" x={206} y={88} w={148} h={104}
              title="App Fleet"
              value={`${analysis.appServers} node${analysis.appServers === 1 ? '' : 's'}`}
              sub="~2K/s per node"
              health={analysis.appHealth} pct={appPct}
              selected={selectedId === 'app'} isBottleneck={false} onSelect={setSelectedId}
            />
            <NodeBox
              id="cache" x={412} y={28} w={150} h={96}
              title="Redis Cache"
              value={compactRate(analysis.cachePeakRps)}
              sub={cacheOutage ? 'Outage · 0% hit' : `${effectiveHit}% reads hit`}
              health={analysis.cacheHealth} pct={analysis.cacheLoadPct}
              selected={selectedId === 'cache'} isBottleneck={bnNodeId === 'cache'} onSelect={setSelectedId}
            />
            <NodeBox
              id="dbRead" x={628} y={28} w={150} h={96}
              title="DB Reads"
              value={compactRate(analysis.dbReadPeakRps)}
              sub={compactPct(analysis.dbReadLoadPct, 'of 1 PG')}
              health={analysis.dbReadHealth} pct={analysis.dbReadLoadPct}
              selected={selectedId === 'dbRead'} isBottleneck={bnNodeId === 'dbRead'} onSelect={setSelectedId}
            />
            <NodeBox
              id="dbWrite" x={628} y={158} w={150} h={96}
              title="DB Writes"
              value={compactRate(analysis.writePeakRps)}
              sub={compactPct(analysis.dbWriteLoadPct, 'of primary')}
              health={analysis.dbWriteHealth} pct={analysis.dbWriteLoadPct}
              selected={selectedId === 'dbWrite'} isBottleneck={bnNodeId === 'dbWrite'} onSelect={setSelectedId}
            />

            {/* Storage cylinder (interactive) */}
            <g
              class="env-node env-node--interactive"
              data-health={analysis.storageHealth}
              data-selected={selectedId === 'storage' ? '1' : '0'}
              data-bottleneck={storageIsBn ? '1' : '0'}
              role="button"
              tabIndex={0}
              aria-label={`Storage: ${analysis.nvmeNodes4TB} times 4TB NVMe, ${human(analysis.indexedTotalBytes, 'bytes')} total. Click to inspect formula.`}
              aria-pressed={selectedId === 'storage'}
              onClick={() => setSelectedId('storage')}
              onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedId('storage') } }}
            >
              <ellipse cx="870" cy="142" rx="48" ry="13" class="env-node__box" />
              <path d="M822 142 L822 196 A48 13 0 0 0 918 196 L918 142" class="env-node__box" />
              <ellipse cx="870" cy="142" rx="48" ry="13" class="env-node__cap" />
              <text x="870" y="172" text-anchor="middle" class="env-node__val" style="font-size:13px">{analysis.nvmeNodes4TB}×4TB</text>
              <text x="870" y="189" text-anchor="middle" class="env-node__sub" style="font-size:10px">{human(analysis.indexedTotalBytes, 'bytes')}</text>
              <rect x="834" y="218" width="72" height="5" rx="2.5" class="env-node__track" />
              <rect x="834" y="218" width={(72 * Math.min(100, Math.max(6, storagePct))) / 100} height="5" rx="2.5" class="env-node__fill" data-health={analysis.storageHealth} />
              {storageIsBn ? <NodeBadge x={912} y={102} text={analysis.storageHealth === 'hot' ? 'BOTTLENECK' : 'WATCH'} health={analysis.storageHealth} /> : null}
            </g>
          </svg>
        </div>

        <div class="env-inspector" data-health={activeInfo.health} role="region" aria-label={`Inspector for ${activeInfo.name}`}>
          <div class="env-inspector__head">
            <strong class="small">{activeInfo.name}</strong>
            <span class="mono small env-inspector__formula">{activeInfo.formula}</span>
          </div>
          <p class="small muted m0">
            <span>{activeInfo.assumption}.</span> <strong>Scale lever:</strong> {activeInfo.lever}
          </p>
        </div>
      </div>

      <div class="card stack" style="gap:0.45rem">
        <div class="row row--between small" style="flex-wrap:wrap;gap:0.4rem">
          <span class="row" style="gap:0.4rem;align-items:center">
            <strong>Storage footprint (retained)</strong>
            <InfoTip
              title="Storage footprint"
              summary="Raw payloads multiply quickly in production once you add high-availability replicas (3×) and secondary B-Tree/GIN indexes (+20%)."
              formula="Total = Raw retained × 3 replicas × 1.2 index overhead"
              rule="Plan NVMe capacity for total disk, not raw payload size, and tier cold rows to object storage."
            />
          </span>
          <span class="mono">{human(analysis.indexedTotalBytes, 'bytes')} total ({analysis.nvmeNodes4TB} × 4 TB NVMe)</span>
        </div>
        <div class="env-stackbar" role="img" aria-label={`Raw ${human(rawBytes, 'bytes')}, replication overhead ${human(replExtra, 'bytes')}, index overhead ${human(idxExtra, 'bytes')}`}>
          <i class="env-stackbar__seg env-stackbar__seg--a" style={`width:${(rawBytes / totalBytes) * 100}%`} />
          <i class="env-stackbar__seg env-stackbar__seg--b" style={`width:${(replExtra / totalBytes) * 100}%`} />
          <i class="env-stackbar__seg env-stackbar__seg--c" style={`width:${(idxExtra / totalBytes) * 100}%`} />
        </div>
        <div class="env-legend small muted">
          <span><b class="env-dot env-dot--a" />Raw {human(rawBytes, 'bytes')}</span>
          <span><b class="env-dot env-dot--b" />3× Replicas +{human(replExtra, 'bytes')}</span>
          <span><b class="env-dot env-dot--c" />Indexes (+20%) +{human(idxExtra, 'bytes')}</span>
        </div>
      </div>

      <div class="card stack" style="gap:0.45rem" aria-label="Estimated monthly cloud bill">
        <div class="row row--between small" style="flex-wrap:wrap;gap:0.4rem;align-items:center">
          <span class="row" style="gap:0.4rem;align-items:center">
            <strong>Estimated monthly cloud bill (FinOps)</strong>
            <InfoTip
              title="Cloud FinOps estimate"
              summary="Rough order-of-magnitude AWS-style bill so you can answer 'what does this cost per month, and how do you cut it 3×?' in SDE-2 interviews."
              formula="Compute $75/node + DB $380/4TB + Replica $240 + Redis $180 + Egress $0.08/GB"
              rule="Spot the dominant bar first — optimizing a 3% slice rarely moves the bill."
            />
          </span>
          <span class="mono"><strong>{fmtUsd(cost.totalMonthlyUsd)}/mo</strong> <span class="muted">→ {fmtUsd(cost.optimizedMonthlyUsd)} w/ CDN &amp; tiering</span></span>
        </div>
        <div class="env-stackbar" role="img" aria-label={`Monthly cloud cost breakdown totaling ${fmtUsd(cost.totalMonthlyUsd)} per month. Dominant driver: ${cost.dominantCategory}`}>
          <i class="env-stackbar__seg env-stackbar__seg--a" style={`width:${(cost.computeUsd / costDenom) * 100}%`} />
          <i class="env-stackbar__seg env-stackbar__seg--b" style={`width:${(cost.dbStorageUsd / costDenom) * 100}%`} />
          <i class="env-stackbar__seg env-stackbar__seg--d" style={`width:${(cost.cacheUsd / costDenom) * 100}%`} />
          <i class="env-stackbar__seg env-stackbar__seg--c" style={`width:${(cost.egressOriginUsd / costDenom) * 100}%`} />
        </div>
        <div class="env-legend small muted">
          <span><b class="env-dot env-dot--a" />Compute {fmtUsd(cost.computeUsd)}</span>
          <span><b class="env-dot env-dot--b" />DB &amp; Storage {fmtUsd(cost.dbStorageUsd)}</span>
          <span><b class="env-dot env-dot--d" />Redis {fmtUsd(cost.cacheUsd)}</span>
          <span><b class="env-dot env-dot--c" />Egress {fmtUsd(cost.egressOriginUsd)} ({Math.round(cost.egressGbPerMonth).toLocaleString('en-US')} GB/mo)</span>
        </div>
        <p class="small muted m0"><strong>Top cost lever ({cost.dominantCategory}):</strong> {cost.cutLever}</p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Tab 2: AI GPU VRAM Rack, Latency Timeline & vLLM CLI

export function AiVisualPanels({
  result,
  concurrentReqs,
  kvPrecision,
  avgInputTokens,
  avgOutputTokens,
}: {
  result: AiEnvelopeResult
  concurrentReqs: number
  kvPrecision: string
  avgInputTokens: number
  avgOutputTokens: number
}) {
  const [copiedCli, setCopiedCli] = useState(false)
  const gpuCount = result.totalGpusNeeded
  const showGpus = Math.min(8, gpuCount)
  const extraGpus = Math.max(0, gpuCount - showGpus)
  const vramCapPerCard = result.gpuVramBytes
  const clusterCap = Math.max(1, vramCapPerCard * gpuCount)
  const wPctTotal = Math.min(100, (result.modelWeightsBytes / clusterCap) * 100)
  const kvPctTotal = Math.min(100 - wPctTotal, (result.kvBatchBytes / clusterCap) * 100)
  const ovPctTotal = Math.min(100 - wPctTotal - kvPctTotal, (result.runtimeOverheadBytes / clusterCap) * 100)

  const prefillSec = result.ttftMs / 1000
  const totalLat = Math.max(0.05, prefillSec + result.decodeSec)
  const prefillShare = (prefillSec / totalLat) * 100
  const decodeShare = 100 - prefillShare

  const maxCost = Math.max(1, result.dailyCostUncachedUsd * 30)
  const uncachedMonth = result.dailyCostUncachedUsd * 30
  const cachedMonth = result.monthlyCostCachedUsd
  const savedMonth = Math.max(0, uncachedMonth - cachedMonth)

  const fitLabel = result.fitStatus === 'fits'
    ? 'Fits safely'
    : result.fitStatus === 'tight'
      ? 'Tight fit'
      : `TP=${gpuCount} GPUs`

  const copyCli = async () => {
    try { await navigator.clipboard.writeText(result.vllmCommand) } catch { /* clipboard may be blocked */ }
    setCopiedCli(true)
    setTimeout(() => setCopiedCli(false), 1600)
  }

  return (
    <div class="env-grid-2">
      <div class="card stack" style="gap:0.65rem">
        <div class="row row--between" style="flex-wrap:wrap;gap:0.4rem;align-items:center">
          <span class="row" style="gap:0.4rem;align-items:center">
            <strong>{result.gpuLabel} VRAM ({gpuCount} GPU{gpuCount === 1 ? '' : 's'})</strong>
            <InfoTip
              title="VRAM Rack & Roofline"
              summary="Total GPU memory holds static model weights, dynamic KV-cache for concurrent requests, plus ~10% runtime overhead (CUDA graphs & activations, matching vLLM's 0.90 utilization cap)."
              formula="Total = Weights + (2 × L × kv_heads × d × seq × bytes × batch) + 10%"
              rule="Quantizing KV cache to FP8 halves memory per user with minimal quality loss, letting you double concurrency."
            />
          </span>
          <div class="row" style="gap:0.35rem;flex-wrap:wrap">
            <span class="env-fit-badge" data-fit={result.fitStatus}>{fitLabel}</span>
            <span class="chip">{result.rooflineRegime === 'memory-bound' ? 'Memory-BW bound' : 'Compute bound'}</span>
          </div>
        </div>

        <div class="env-gpu-rack" role="img" aria-label={`${gpuCount} ${result.gpuLabel} GPUs holding ${human(result.modelWeightsBytes, 'bytes')} weights, ${human(result.kvBatchBytes, 'bytes')} KV-cache, and ${human(result.runtimeOverheadBytes, 'bytes')} runtime overhead at ${kvPrecision.toUpperCase()}`}>
          {Array.from({ length: showGpus }, (_, idx) => {
            const cardStart = idx * vramCapPerCard
            const weightsOnCard = Math.max(0, Math.min(vramCapPerCard, result.modelWeightsBytes - cardStart))
            const kvStart = result.modelWeightsBytes
            const kvEnd = kvStart + result.kvBatchBytes
            const kvOnCard = Math.max(0, Math.min(cardStart + vramCapPerCard, kvEnd) - Math.max(cardStart, kvStart))
            const ovStart = kvEnd
            const ovEnd = ovStart + result.runtimeOverheadBytes
            const ovOnCard = Math.max(0, Math.min(cardStart + vramCapPerCard, ovEnd) - Math.max(cardStart, ovStart))
            const wH = (weightsOnCard / vramCapPerCard) * 100
            const kH = (kvOnCard / vramCapPerCard) * 100
            const oH = (ovOnCard / vramCapPerCard) * 100
            return (
              <div key={idx} class="env-gpu-card" title={`GPU ${idx + 1}: ${human(weightsOnCard, 'bytes')} weights, ${human(kvOnCard, 'bytes')} KV, ${human(ovOnCard, 'bytes')} runtime`}>
                <div class="env-gpu-card__body">
                  <div class="env-gpu-card__overhead" style={`height:${oH}%`} />
                  <div class="env-gpu-card__kv" style={`height:${kH}%`} />
                  <div class="env-gpu-card__weights" style={`height:${wH}%`} />
                </div>
                <span class="small mono">G{idx + 1}</span>
              </div>
            )
          })}
          {extraGpus > 0 ? <div class="env-gpu-more small mono">+{extraGpus}<br />more</div> : null}
        </div>

        <div class="env-legend small muted">
          <span><b class="env-dot env-dot--a" />Weights {human(result.modelWeightsBytes, 'bytes')} ({wPctTotal.toFixed(0)}%)</span>
          <span><b class="env-dot env-dot--b" />KV {human(result.kvBatchBytes, 'bytes')} ({kvPctTotal.toFixed(0)}%)</span>
          <span><b class="env-dot env-dot--c" />Runtime {human(result.runtimeOverheadBytes, 'bytes')} ({ovPctTotal.toFixed(0)}%)</span>
        </div>

        <p class="small muted m0">
          Max/GPU: <strong class="mono">{result.maxConcurrentPerGpu}</strong> active @ {kvPrecision.toUpperCase()}.{' '}
          {concurrentReqs < 250
            ? 'Below the Roofline ridge point (B* ≈ 295): continuous batching boosts throughput.'
            : 'Above the Roofline ridge point: throughput is compute-bound.'}
        </p>

        <div class="env-cli">
          <div class="row row--between" style="gap:0.4rem;align-items:center">
            <span class="small muted"><strong>Ready-to-run vLLM command</strong></span>
            <button type="button" class="btn btn--small btn--ghost" onClick={copyCli}>{copiedCli ? 'Copied' : 'Copy'}</button>
          </div>
          <code class="mono small env-cli__code">{result.vllmCommand}</code>
        </div>
      </div>

      <div class="stack" style="gap:0.8rem">
        <div class="card stack" style="gap:0.55rem">
          <div class="row row--between" style="align-items:center;flex-wrap:wrap;gap:0.35rem">
            <span class="row" style="gap:0.4rem;align-items:center">
              <strong>Streaming latency waterfall</strong>
              <InfoTip
                title="TTFT vs Decode latency"
                summary="TTFT (Time To First Token) is the parallel prefill pass over your input prompt. Decode generates output tokens one at a time, limited by GPU memory bandwidth."
                formula="Total ≈ (120 ms + 0.04 ms × input tokens) + (output tokens ÷ tok/s)"
                rule="Aim for TTFT < 500 ms for interactive chat. Prefix caching directly slashes TTFT on repeat system prompts."
              />
            </span>
            <span class="mono small">{result.totalLatencySec.toFixed(2)} s total</span>
          </div>
          <div class="env-timeline">
            <div class="env-timeline__prefill" style={`width:${Math.max(10, prefillShare)}%`}>
              <span>TTFT {Math.round(result.ttftMs)}ms</span>
            </div>
            <div class="env-timeline__decode" style={`width:${Math.max(10, decodeShare)}%`}>
              <span>Decode {result.decodeSec.toFixed(2)}s</span>
              <i class="env-stream-cursor" aria-hidden="true" />
            </div>
          </div>
          <p class="small muted m0">
            Prefill reads <strong>{avgInputTokens.toLocaleString('en-US')}</strong> tokens in parallel (compute-bound). Decode streams <strong>{avgOutputTokens.toLocaleString('en-US')}</strong> tokens sequentially (memory-BW bound).
          </p>
        </div>

        <div class="card stack" style="gap:0.55rem">
          <div class="row row--between" style="flex-wrap:wrap;gap:0.35rem;align-items:center">
            <span class="row" style="gap:0.4rem;align-items:center">
              <strong>Monthly bill (prefix cache)</strong>
              <InfoTip
                title="Prefix caching discount"
                summary="Providers cache shared prompt prefixes (system prompt, RAG instructions, conversation history) and bill cache hits at 0.1× the normal input token price."
                formula="Effective input factor = (1 − hit) + (hit × 0.1)"
                rule="Always put static instructions first and dynamic user input last so your prefix stays cacheable."
              />
            </span>
            <span class="env-save-badge">Save ${Math.round(savedMonth).toLocaleString('en-US')}/mo (−{result.savingsPct.toFixed(0)}%)</span>
          </div>
          <div class="env-cost-row">
            <span class="small muted">Uncached</span>
            <div class="env-cost-track"><i class="env-cost-fill env-cost-fill--muted" style="width:100%" /></div>
            <span class="mono small">${Math.round(uncachedMonth).toLocaleString('en-US')}</span>
          </div>
          <div class="env-cost-row">
            <span class="small"><strong>Cached</strong></span>
            <div class="env-cost-track"><i class="env-cost-fill env-cost-fill--accent" style={`width:${Math.max(2, (cachedMonth / maxCost) * 100)}%`} /></div>
            <span class="mono small"><strong>${Math.round(cachedMonth).toLocaleString('en-US')}</strong></span>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Tab 3: Queueing Curve & Fan-out Tail Matrix

export function QueueVisualPanels({
  result,
  utilizationPct,
  fanoutServers,
  slowServerPct,
  hedged,
  onPickRho,
}: {
  result: QueueTailResult
  utilizationPct: number
  fanoutServers: number
  slowServerPct: number
  hedged: boolean
  onPickRho?: (rhoPct: number) => void
}) {
  const W = 440, H = 200, padL = 42, padR = 16, padT = 20, padB = 30
  const maxY = 20
  const sx = (rhoPct: number) => padL + ((rhoPct / 100) * (W - padL - padR))
  const sy = (mult: number) => H - padB - (Math.min(maxY, mult) / maxY) * (H - padT - padB)
  const pathD = result.curve.map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${sx(pt.rhoPct).toFixed(1)},${sy(pt.multiplier).toFixed(1)}`).join(' ')
  const curX = sx(Math.min(98, Math.max(5, utilizationPct)))
  const curY = sy(result.multiplier)
  const cliffX = sx(80)
  const queueDepth = utilizationPct >= 90 ? 7 : utilizationPct >= 80 ? 5 : utilizationPct >= 65 ? 3 : 1

  const tiles = Math.min(100, Math.max(1, Math.round(fanoutServers)))
  const slowProb = hedged ? (slowServerPct / 100) ** 2 : slowServerPct / 100
  const defaultSlowCount = Math.max(0, Math.min(tiles, Math.round(tiles * slowProb) || (result.effectiveSlowPct > 15 && !hedged ? 1 : 0)))

  const [simResult, setSimResult] = useState<{ stragglerIdxs: number[]; rescued: boolean } | null>(null)
  useEffect(() => { setSimResult(null) }, [fanoutServers, slowServerPct, hedged])

  const simulateOne = () => {
    const p = Math.min(0.5, Math.max(0, slowServerPct / 100))
    const rawStragglers: number[] = []
    for (let i = 0; i < tiles; i++) {
      if (Math.random() < p) rawStragglers.push(i)
    }
    if (!hedged) {
      setSimResult({ stragglerIdxs: rawStragglers, rescued: false })
      return
    }
    // Hedged request retries each slow call once — survives only if backup is also slow.
    const stillSlow = rawStragglers.filter(() => Math.random() < p)
    setSimResult({ stragglerIdxs: stillSlow, rescued: rawStragglers.length > 0 && stillSlow.length === 0 })
  }

  const handleCurveClick = (e: MouseEvent) => {
    if (!onPickRho) return
    const svg = e.currentTarget as SVGSVGElement
    const rect = svg.getBoundingClientRect()
    const xSvg = ((e.clientX - rect.left) / rect.width) * W
    const rho = Math.round(((xSvg - padL) / (W - padL - padR)) * 100)
    onPickRho(Math.max(10, Math.min(95, rho)))
  }

  return (
    <div class="env-grid-2">
      <div class="card stack" style="gap:0.55rem">
        <div class="row row--between" style="flex-wrap:wrap;gap:0.35rem;align-items:center">
          <span class="row" style="gap:0.4rem;align-items:center">
            <strong>Kingman hockey-stick curve</strong>
            <InfoTip
              title="Kingman's formula"
              summary="Wait time scales with ρ / (1 − ρ). Past 80% utilization, tiny traffic bursts multiply latency dramatically because queues cannot drain fast enough."
              formula="Wait ≈ (ρ ÷ (1 − ρ)) × ((1 + c_s²) ÷ 2) × τ"
              rule="Click anywhere on the curve to snap utilization (ρ) live. Keep production tiers below 70–75% ρ."
            />
          </span>
          <span class="mono small" data-health={utilizationPct >= 85 ? 'hot' : utilizationPct >= 70 ? 'warn' : 'ok'}>
            {result.multiplier.toFixed(1)}× service time
          </span>
        </div>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          class={`env-svg${onPickRho ? ' env-svg--clickable' : ''}`}
          role="img"
          aria-label={`Response time multiplier is ${result.multiplier.toFixed(1)}x at ${utilizationPct}% utilization`}
          onClick={handleCurveClick}
        >
          <rect x={cliffX} y={padT} width={W - padR - cliffX} height={H - padT - padB} class="env-danger-zone" />
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} class="env-axis" />
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} class="env-axis" />
          <line x1={cliffX} y1={padT} x2={cliffX} y2={H - padB} class="env-cliff-line" />
          <text x={cliffX - 4} y={padT + 14} text-anchor="end" class="env-hand-note" style="font-size:13px">80% cliff →</text>
          <path d={pathD} class="env-curve" fill="none" />
          <circle cx={curX} cy={curY} r="7" class="env-curve-dot-ring" />
          <circle cx={curX} cy={curY} r="4.5" class="env-curve-dot" />
          <text x={W / 2} y={H - 6} text-anchor="middle" class="env-node__sub">Server utilization (ρ) · click to test</text>
          <text x={14} y={H / 2} text-anchor="middle" transform={`rotate(-90 14 ${H / 2})`} class="env-node__sub">Latency ×</text>
          <text x={padL} y={H - padB + 14} class="env-node__sub" style="font-size:9px">0%</text>
          <text x={cliffX} y={H - padB + 14} text-anchor="middle" class="env-node__sub" style="font-size:9px">80%</text>
          <text x={W - padR} y={H - padB + 14} text-anchor="end" class="env-node__sub" style="font-size:9px">98%</text>
          <text x={padL - 6} y={padT + 4} text-anchor="end" class="env-node__sub" style="font-size:9px">20×</text>
          <text x={padL - 6} y={H - padB + 3} text-anchor="end" class="env-node__sub" style="font-size:9px">0×</text>
        </svg>

        <div class="env-queue-line" aria-label={`Visual queue depth: ${queueDepth} waiting requests`}>
          <span class="small muted">Queue line:</span>
          <div class="env-queue-dots">
            {Array.from({ length: queueDepth }, (_, idx) => (
              <i key={idx} class="env-queue-dot" data-hot={utilizationPct >= 80 ? '1' : '0'} style={`animation-delay:${idx * 110}ms`} />
            ))}
          </div>
          <span class="small muted mono">{Math.round(result.waitMs)} ms wait</span>
        </div>

        <div class="env-littles">
          <div class="env-littles__item">
            <span class="small muted">Max safe ρ (&lt;2× latency)</span>
            <strong class="mono">{result.safeRhoFor2xPct}%</strong>
          </div>
          <div class="env-littles__item">
            <span class="small muted">In-flight @ 100 RPS (L=λW)</span>
            <strong class="mono">{result.inFlightAt100Rps.toFixed(1)} reqs</strong>
          </div>
        </div>
      </div>

      <div class="card stack" style="gap:0.65rem">
        <div class="row row--between" style="flex-wrap:wrap;gap:0.35rem;align-items:center">
          <span class="row" style="gap:0.4rem;align-items:center">
            <strong>Fan-out tail matrix ({fanoutServers} servers)</strong>
            <InfoTip
              title="Fan-out tail amplification"
              summary="When one user request waits for N parallel backend calls, the user feels the SLOWEST server. Even a tiny 1% straggler rate explodes into 63.4% slow requests at N=100."
              formula="P(slow) = 1 − (1 − p)^N  |  Hedged: 1 − (1 − p²)^N"
              rule="Send a backup request after p95 latency (tied/hedged requests) to collapse tail latency for ~5% extra load."
            />
          </span>
          <button type="button" class="btn btn--small" onClick={simulateOne}>Simulate request</button>
        </div>

        <div class="env-tail-grid" role="img" aria-label={`${tiles} fan-out server tiles; ${result.effectiveSlowPct.toFixed(1)}% chance a request hits a slow server`}>
          {Array.from({ length: tiles }, (_, idx) => {
            const slow = simResult ? simResult.stragglerIdxs.includes(idx) : idx < defaultSlowCount
            return <i key={idx} class="env-tail-cell" data-slow={slow ? '1' : '0'} />
          })}
        </div>

        {simResult ? (
          <p class="small env-sim-note m0" data-rescued={simResult.rescued ? '1' : '0'}>
            {simResult.stragglerIdxs.length > 0
              ? `Straggler hit on ${simResult.stragglerIdxs.length} server${simResult.stragglerIdxs.length === 1 ? '' : 's'} — user felt the tail!`
              : simResult.rescued
                ? 'Hit a straggler — p95 hedge rescued it cleanly!'
                : `Clean hit — all ${tiles} servers responded fast.`}
          </p>
        ) : null}

        <div class="env-cost-row">
          <span class="small muted">Unhedged</span>
          <div class="env-cost-track"><i class="env-cost-fill env-cost-fill--hot" style={`width:${Math.min(100, result.pSlowUnhedgedPct)}%`} /></div>
          <span class="mono small">{result.pSlowUnhedgedPct.toFixed(1)}%</span>
        </div>
        <div class="env-cost-row">
          <span class="small"><strong>Hedged p95</strong></span>
          <div class="env-cost-track"><i class="env-cost-fill env-cost-fill--ok" style={`width:${Math.max(1, Math.min(100, result.pSlowHedgedPct))}%`} /></div>
          <span class="mono small"><strong>{result.pSlowHedgedPct.toFixed(2)}%</strong></span>
        </div>
        <p class="small muted m0">
          {hedged
            ? 'Hedging sends a backup read after p95 latency: tail slow-downs drop dramatically for ~5% extra load.'
            : `Without hedging, ${slowServerPct}% slow rate across ${fanoutServers} parallel calls makes ${result.pSlowUnhedgedPct.toFixed(1)}% of requests wait.`}
        </p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Tab 4: Consistent Hash Ring, Bloom Probe & Engine Pyramid

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const rad = (d: number) => ((d - 90) * Math.PI) / 180
  const x1 = cx + r * Math.cos(rad(startDeg))
  const y1 = cy + r * Math.sin(rad(startDeg))
  const x2 = cx + r * Math.cos(rad(endDeg - 0.8))
  const y2 = cy + r * Math.sin(rad(endDeg - 0.8))
  const large = endDeg - startDeg > 180 ? 1 : 0
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

export function StorageRingVisuals({
  result,
  nodes,
  vnodes,
  previewAdd,
  onTogglePreview,
}: {
  result: StorageRingResult
  nodes: number
  vnodes: number
  previewAdd: boolean
  onTogglePreview: () => void
}) {
  const colors = ['var(--env-ok)', 'var(--accent)', 'var(--text-muted)', 'var(--env-mid)', 'var(--done)', 'var(--env-hot)']
  const bloomBits = 24
  const [probeKey, setProbeKey] = useState('user:42')
  const probeIdxs = new Set(bloomProbeIndices(probeKey, bloomBits, result.bloomHashes))

  return (
    <div class="env-grid-2">
      <div class="card stack" style="gap:0.6rem;align-items:center">
        <div class="row row--between" style="width:100%;flex-wrap:wrap;gap:0.35rem;align-items:center">
          <span class="row" style="gap:0.4rem;align-items:center">
            <strong>Consistent hash ring ({nodes} nodes)</strong>
            <InfoTip
              title="Consistent hash ring"
              summary="Instead of modulo hashing (key % N), which reshuffles almost every key when scaling, consistent hashing places nodes and keys on a 360° ring. Adding a node moves only ~1/(N+1) of keys."
              formula="Migration = 1 ÷ (N + 1)  |  Std dev σ ≈ 1 ÷ √vnodes"
              rule="Use 100–200 virtual nodes per physical server so load skew stays under ±10%."
            />
          </span>
          <button type="button" class="btn btn--small" aria-pressed={previewAdd} onClick={onTogglePreview}>
            {previewAdd ? `Hide node ${nodes + 1}` : `+ Preview node ${nodes + 1}`}
          </button>
        </div>
        <svg viewBox="0 0 240 240" class="env-ring-svg" role="img" aria-label={`Consistent hash ring with ${nodes} nodes and ${vnodes} virtual nodes per server; adding one node moves ${result.migrationPct.toFixed(1)}% of keys`}>
          <circle cx="120" cy="120" r="88" class="env-ring-base" fill="none" />
          {result.arcs.map((a, idx) => (
            <path
              key={idx}
              d={arcPath(120, 120, 88, a.startDeg, a.endDeg)}
              fill="none"
              stroke={previewAdd && a.movesOnAdd ? 'var(--env-hot)' : colors[a.nodeIdx % colors.length]}
              stroke-width={previewAdd && a.movesOnAdd ? 16 : 12}
              class={previewAdd && a.movesOnAdd ? 'env-ring-move' : 'env-ring-arc'}
              stroke-linecap="butt"
            />
          ))}
          <text x="120" y="114" text-anchor="middle" class="env-node__val" style="font-size:20px">{result.migrationPct.toFixed(1)}%</text>
          <text x="120" y="133" text-anchor="middle" class="env-node__sub" style="font-size:11px">keys move on +1</text>
          <text x="120" y="150" text-anchor="middle" class="env-node__sub" style="font-size:10px">σ ≈ ±{result.sigmaPct.toFixed(1)}%</text>
        </svg>
        <p class="small muted m0" style="text-align:center">
          {previewAdd
            ? `Highlighted arc shows the ~1/(N+1) = ${result.migrationPct.toFixed(1)}% of keys reassigned to Node ${nodes + 1}.`
            : `With ${vnodes} vnodes/node, load spread stays near ±${result.sigmaPct.toFixed(1)}% instead of skewed shards.`}
        </p>
      </div>

      <div class="stack" style="gap:0.8rem">
        <div class="card stack" style="gap:0.55rem">
          <div class="row row--between" style="flex-wrap:wrap;gap:0.35rem;align-items:center">
            <span class="row" style="gap:0.4rem;align-items:center">
              <strong>Bloom filter bit array</strong>
              <InfoTip
                title="Bloom filter"
                summary="A compact probabilistic bitset used before disk reads in LSM databases. It guarantees zero false negatives: if any probed bit is 0, the key is definitely absent."
                formula="bits/item = −ln(p) ÷ (ln 2)²  |  k = bits/item × ln 2"
                rule="Adding +4.8 bits/item cuts the false-positive rate by 10× (1% FP ≈ 9.6 bits/item)."
              />
            </span>
            <span class="mono small">{result.bloomHashes} hashes · {result.bloomBitsPerItem.toFixed(1)} bits/item</span>
          </div>

          <div class="env-bloom-probe">
            <label class="sr" for="bloom-probe-key">Test key</label>
            <input
              id="bloom-probe-key"
              type="text"
              class="env-bloom-probe__input mono small"
              value={probeKey}
              placeholder="Type a key…"
              onInput={(e) => setProbeKey((e.target as HTMLInputElement).value)}
            />
            {['user:42', 'order:991', 'ghost:key'].map((sample) => (
              <button
                key={sample}
                type="button"
                class="btn btn--small btn--ghost"
                aria-pressed={probeKey === sample}
                onClick={() => setProbeKey(sample)}
              >
                {sample}
              </button>
            ))}
          </div>

          <div class="env-bloom-strip" role="img" aria-label={`Bloom filter probing ${result.bloomHashes} hash slots for key ${probeKey}`}>
            {Array.from({ length: bloomBits }, (_, i) => (
              <span key={i} class="env-bloom-bit" data-on={probeIdxs.has(i) ? '1' : '0'}>{probeIdxs.has(i) ? '1' : '0'}</span>
            ))}
          </div>
          <p class="small muted m0">
            RAM: <strong class="mono">{human(result.bloomBytes, 'bytes')}</strong>. All {result.bloomHashes} bits = 1 → probably present (or FP); any 0 → guaranteed absent.
          </p>
        </div>

        <div class="card stack" style="gap:0.5rem">
          <span class="row" style="gap:0.4rem;align-items:center">
            <strong>B-Tree height vs LSM levels</strong>
            <InfoTip
              title="B-Tree vs LSM-Tree"
              summary="B-Trees update pages in place for predictable low read latency (height grows with log base ~500). LSM-Trees append writes sequentially into sorted SSTable levels, relying on Bloom filters to skip empty levels on reads."
              formula="B-Tree ≈ ⌈log₅₀₀(rows)⌉  |  LSM ≈ ⌈log₁₀(bytes ÷ 64 MB)⌉"
              rule="Pick B-Tree (Postgres) for read-heavy OLTP; pick LSM (RocksDB/Cassandra) for sustained write-heavy ingest."
            />
          </span>
          <div class="env-engine-compare">
            <div class="env-pyramid-box">
              <span class="small"><strong>B-Tree</strong> ({result.btreeHeight} levels)</span>
              <div class="env-pyramid">
                {Array.from({ length: result.btreeHeight }, (_, l) => (
                  <div key={l} class="env-pyramid__bar" style={`width:${26 + ((l + 1) / result.btreeHeight) * 74}%`} />
                ))}
              </div>
              <span class="small muted">Fast point reads (cached top)</span>
            </div>
            <div class="env-pyramid-box">
              <span class="small"><strong>LSM Tree</strong> ({result.lsmLevels} levels)</span>
              <div class="env-pyramid">
                {Array.from({ length: result.lsmLevels }, (_, l) => (
                  <div key={l} class="env-pyramid__bar env-pyramid__bar--lsm" style={`width:${22 + ((l + 1) / result.lsmLevels) * 78}%`} />
                ))}
              </div>
              <span class="small muted">{result.lsmWastedReadsWithBloom.toFixed(2)} wasted reads (w/ Bloom)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
