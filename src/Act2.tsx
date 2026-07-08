import { useEffect, useMemo, useRef, useState } from 'react'
import { FixedSizeList, type ListChildComponentProps } from 'react-window'
import { generateBets, type Bet } from './mockData'
import BetRow from './BetRow'

const MAX_ROWS = 100_000
const ROW_HEIGHT = 40
const VIEWPORT_HEIGHT = 420
const GUARD_THRESHOLD = 25_000 // above this, non-virtualized rendering needs confirmation

// Generate the maximum dataset once; any "size N" is just the first N rows.
function useMaxDataset() {
  return useMemo(() => generateBets(MAX_ROWS), [])
}

// Rolling frame-time / FPS meter driven by requestAnimationFrame.
function useFrameStats() {
  const ref = useRef({ ms: 0, fps: 0 })
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const buf: number[] = []
    const tick = (t: number) => {
      const delta = t - last
      last = t
      buf.push(delta)
      if (buf.length > 40) buf.shift()
      const avg = buf.reduce((a, b) => a + b, 0) / buf.length
      ref.current = { ms: avg, fps: avg > 0 ? 1000 / avg : 0 }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return ref
}

function heapMb(): number | null {
  const perf = performance as Performance & { memory?: { usedJSHeapSize: number } }
  if (perf.memory && typeof perf.memory.usedJSHeapSize === 'number') {
    return perf.memory.usedJSHeapSize / (1024 * 1024)
  }
  return null
}

export default function Act2() {
  const data = useMaxDataset()
  const [size, setSize] = useState(1000)
  const [virtual, setVirtual] = useState(true)
  const [confirmedSize, setConfirmedSize] = useState(0) // last size the user OK'd for non-virtual
  const now = useMemo(() => Date.now(), [])

  const viewportRef = useRef<HTMLDivElement>(null)
  const frameStats = useFrameStats()

  const [metrics, setMetrics] = useState({
    domNodes: 0,
    heap: heapMb(),
    frameMs: 0,
    fps: 0,
  })

  const rows = useMemo(() => data.slice(0, size), [data, size])

  const needsConfirm = !virtual && size > GUARD_THRESHOLD && confirmedSize < size

  // Sample DOM / heap / frame metrics ~4x per second.
  useEffect(() => {
    const t = setInterval(() => {
      const el = viewportRef.current
      const domNodes = el ? el.querySelectorAll('[data-row]').length : 0
      setMetrics({
        domNodes,
        heap: heapMb(),
        frameMs: frameStats.current.ms,
        fps: frameStats.current.fps,
      })
    }, 250)
    return () => clearInterval(t)
  }, [frameStats])

  const Row = ({ index, style }: ListChildComponentProps) => (
    <BetRow bet={rows[index]} now={now} style={style} />
  )

  const fmt = (n: number) => n.toLocaleString('en-US')

  return (
    <section className="act">
      <div className="act-tag">Act 2 · Performance</div>
      <h2>A window over the DOM</h2>
      <p className="lede">
        Load the whole feed into one scrollable list. Rendering every row floods the DOM and
        memory; virtualization paints only the ~dozen rows on screen — a window that slides as you
        scroll.
      </p>
      <p className="tieback">
        Same idea as Act 1 — a <b>window</b>. Pagination windows the data you <b>fetch</b>;
        virtualization windows the rows you <b>paint</b>. Different problem, different fix; a big
        live list usually needs both.
      </p>

      <div className="card">
        <div className="controls">
          <div className="control" style={{ flex: 1 }}>
            <span className="label">Dataset size · {fmt(size)} rows</span>
            <input
              type="range"
              min={1000}
              max={MAX_ROWS}
              step={1000}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
            />
          </div>

          <div className="control">
            <span className="label">Virtualization</span>
            <div className="segmented">
              <button className={virtual ? 'accent active' : ''} onClick={() => setVirtual(true)}>
                On
              </button>
              <button className={!virtual ? 'active' : ''} onClick={() => setVirtual(false)}>
                Off
              </button>
            </div>
          </div>
        </div>

        <div className="metrics">
          <div className="metric">
            <div className="m-label">Rows loaded</div>
            <div className="m-value">{fmt(size)}</div>
            <div className="m-sub">in the dataset</div>
          </div>
          <div className={`metric ${metrics.domNodes > 500 ? 'bad' : 'good'}`}>
            <div className="m-label">DOM nodes rendered</div>
            <div className="m-value">{fmt(metrics.domNodes)}</div>
            <div className="m-sub">row elements in list</div>
          </div>
          <div className="metric">
            <div className="m-label">JS heap ≈</div>
            <div className="m-value">
              {metrics.heap === null ? '—' : `${metrics.heap.toFixed(0)} MB`}
            </div>
            <div className="m-sub">
              {metrics.heap === null ? '(Chromium only)' : 'approx · used'}
            </div>
          </div>
          <div className={`metric ${metrics.frameMs > 24 ? 'bad' : 'good'}`}>
            <div className="m-label">Frame time / FPS</div>
            <div className="m-value">{metrics.frameMs.toFixed(1)} ms</div>
            <div className="m-sub">{metrics.fps.toFixed(0)} fps · rolling avg</div>
          </div>
        </div>

        <div className="proportion">
          <div className="prop-head mono">
            <span>{fmt(size)} rows exist</span>
            <span className="prop-painted">
              ~{fmt(metrics.domNodes)} painted in the DOM
            </span>
          </div>
          <div className="prop-bar" title={`${fmt(metrics.domNodes)} of ${fmt(size)} rows are in the DOM`}>
            <div
              className={`prop-fill ${virtual ? 'good' : 'bad'}`}
              style={{ width: `${Math.max(0.4, Math.min(100, (metrics.domNodes / Math.max(1, size)) * 100))}%` }}
            />
          </div>
          <div className="prop-sub mono">
            {virtual
              ? 'virtualization on — the painted window barely moves as the dataset grows'
              : 'virtualization off — every row is painted, so the fill tracks the whole dataset'}
          </div>
        </div>

        {needsConfirm ? (
          <div className="guard">
            <div className="g-title">⚠ this will render {fmt(size)} real DOM nodes</div>
            <div className="g-body">
              Non-virtualized, that means {fmt(size)} row elements mounted at once — expect the
              tab to jank while it lays out and while you scroll. That jank is exactly the
              lesson. Virtualization keeps it at ~{Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + 6}.
            </div>
            <button className="btn danger" onClick={() => setConfirmedSize(size)}>
              Render {fmt(size)} nodes anyway
            </button>
          </div>
        ) : virtual ? (
          <FixedSizeList
            height={VIEWPORT_HEIGHT}
            width="100%"
            itemCount={size}
            itemSize={ROW_HEIGHT}
            outerRef={viewportRef}
            className="viewport"
          >
            {Row}
          </FixedSizeList>
        ) : (
          <div className="viewport" ref={viewportRef}>
            {rows.map((b: Bet) => (
              <BetRow key={b.id} bet={b} now={now} />
            ))}
          </div>
        )}

        <p className="caption">
          Pagination bounds what you <b>fetch</b>; virtualization bounds what you <b>paint</b>.
          Different problem, different fix. With virtualization <b>On</b>, DOM nodes stay near a
          dozen no matter the size. Turn it <b>Off</b>, push the slider up, and scroll — watch DOM
          nodes, heap, and frame time climb. A big live list usually needs both.
        </p>
      </div>
    </section>
  )
}
