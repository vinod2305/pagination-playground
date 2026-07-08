import { useEffect, useMemo, useRef, useState } from 'react'
import { generateBets, makeNewerBet, type Bet } from './mockData'
import BetRow from './BetRow'

const PAGE_SIZE = 15
const BASE_ROWS = 4800 // seeded near 5000 so live inserts can cross the deep-offset note
const RATES: Record<string, number> = { off: 0, slow: 1500, fast: 400 }

type Mode = 'offset' | 'cursor'
type Live = 'off' | 'slow' | 'fast'

interface LastView {
  high: number
  low: number
}

export default function Act1() {
  const [bets, setBets] = useState<Bet[]>(() => generateBets(BASE_ROWS))
  const [mode, setMode] = useState<Mode>('offset')
  const [live, setLive] = useState<Live>('off')

  const [offsetPage, setOffsetPage] = useState(0)
  const [cursorStack, setCursorStack] = useState<number[]>([Number.POSITIVE_INFINITY])

  const [view, setView] = useState<Bet[]>(() => bets.slice(0, PAGE_SIZE))
  const [dupIds, setDupIds] = useState<Set<number>>(new Set())
  const [dupTotal, setDupTotal] = useState(0)
  const [gapTotal, setGapTotal] = useState(0)

  const lastViewRef = useRef<LastView | null>(null)
  const betsRef = useRef(bets)
  betsRef.current = bets

  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  // ---- live inserts: PREPEND a newer bet each tick ----
  useEffect(() => {
    const ms = RATES[live]
    if (!ms) return
    const t = setInterval(() => {
      setBets((prev) => [makeNewerBet(prev[0].id), ...prev])
    }, ms)
    return () => clearInterval(t)
  }, [live])

  // ---- fetching a page from the CURRENT dataset ----
  function fetchPage(m: Mode, oPage: number, cStack: number[], data: Bet[]): Bet[] {
    if (m === 'offset') {
      const start = oPage * PAGE_SIZE
      return data.slice(start, start + PAGE_SIZE)
    }
    const cursor = cStack[cStack.length - 1]
    const out: Bet[] = []
    for (let i = 0; i < data.length && out.length < PAGE_SIZE; i++) {
      if (data[i].id < cursor) out.push(data[i])
    }
    return out
  }

  // reset everything when the pagination mode changes
  function switchMode(m: Mode) {
    setMode(m)
    setOffsetPage(0)
    setCursorStack([Number.POSITIVE_INFINITY])
    setDupTotal(0)
    setGapTotal(0)
    setDupIds(new Set())
    const first = fetchPage(m, 0, [Number.POSITIVE_INFINITY], betsRef.current)
    setView(first)
    lastViewRef.current = first.length
      ? { high: first[0].id, low: first[first.length - 1].id }
      : null
  }

  // ---- navigation with drift instrumentation ----
  function navigate(dir: 1 | -1) {
    const data = betsRef.current
    let nextOffset = offsetPage
    let nextStack = cursorStack
    let newView: Bet[]

    if (mode === 'offset') {
      nextOffset = offsetPage + dir
      if (nextOffset < 0) return
      newView = fetchPage('offset', nextOffset, cursorStack, data)
      if (newView.length === 0) return
    } else {
      if (dir === 1) {
        if (view.length === 0) return
        const newCursor = view[view.length - 1].id // smallest id seen carries forward
        const probe = fetchPage('cursor', 0, [newCursor], data)
        if (probe.length === 0) return
        nextStack = [...cursorStack, newCursor]
        newView = probe
      } else {
        if (cursorStack.length <= 1) return
        nextStack = cursorStack.slice(0, -1)
        newView = fetchPage('cursor', 0, nextStack, data)
      }
    }

    // score drift against the previously displayed page (adjacency check)
    const last = lastViewRef.current
    const flash = new Set<number>()
    if (last && newView.length) {
      const newHigh = newView[0].id
      const newLow = newView[newView.length - 1].id
      if (dir === 1) {
        const expected = last.low - 1
        const diff = newHigh - expected
        if (diff > 0) {
          setDupTotal((n) => n + diff)
          for (const b of newView) if (b.id >= last.low) flash.add(b.id)
        } else if (diff < 0) {
          setGapTotal((n) => n - diff)
        }
      } else {
        const expected = last.high + 1
        const diff = newLow - expected
        if (diff > 0) {
          setGapTotal((n) => n + diff)
        } else if (diff < 0) {
          setDupTotal((n) => n - diff)
          for (const b of newView) if (b.id <= last.high) flash.add(b.id)
        }
      }
      lastViewRef.current = { high: newHigh, low: newLow }
    } else if (newView.length) {
      lastViewRef.current = { high: newView[0].id, low: newView[newView.length - 1].id }
    }

    setOffsetPage(nextOffset)
    setCursorStack(nextStack)
    setView(newView)
    setDupIds(flash)
  }

  const pageNumber = mode === 'offset' ? offsetPage + 1 : cursorStack.length
  const cursorVal = cursorStack[cursorStack.length - 1]
  const canPrev = mode === 'offset' ? offsetPage > 0 : cursorStack.length > 1
  const canNext = useMemo(() => {
    if (mode === 'offset') return (offsetPage + 1) * PAGE_SIZE < bets.length
    if (view.length === 0) return false
    const lowest = view[view.length - 1].id
    return lowest > 1
  }, [mode, offsetPage, bets.length, view])

  const stable = dupTotal === 0 && gapTotal === 0
  const showDeepNote = mode === 'offset' && bets.length > 5000

  return (
    <section className="act">
      <div className="act-tag">Act 1 · Correctness</div>
      <h2>Does your pagination stay correct when data changes?</h2>
      <p className="lede">
        Page through a live feed of settled bets while new ones arrive at the top. Offset
        pagination re-shows and skips rows as the list shifts; cursor pagination pages by a
        stable key and stays exact.
      </p>

      <div className="card">
        <div className="controls">
          <div className="control">
            <span className="label">Pagination mode</span>
            <div className="segmented">
              <button
                className={`accent${mode === 'offset' ? ' active' : ''}`}
                onClick={() => switchMode('offset')}
              >
                Offset
              </button>
              <button
                className={`accent${mode === 'cursor' ? ' active' : ''}`}
                onClick={() => switchMode('cursor')}
              >
                Cursor
              </button>
            </div>
          </div>

          <div className="control">
            <span className="label">Live inserts</span>
            <div className="segmented">
              {(['off', 'slow', 'fast'] as Live[]).map((r) => (
                <button
                  key={r}
                  className={live === r ? 'active' : ''}
                  onClick={() => setLive(r)}
                >
                  {r === 'off' ? 'Off' : r === 'slow' ? 'Slow' : 'Fast'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pager">
          <button className="btn" disabled={!canPrev} onClick={() => navigate(-1)}>
            ← Prev
          </button>
          <button className="btn" disabled={!canNext} onClick={() => navigate(1)}>
            Next →
          </button>
          <span className="page-meta mono">
            Page <b>{pageNumber}</b>
            {mode === 'offset' ? (
              <>
                {' '}
                · offset=<b>{offsetPage * PAGE_SIZE}</b> · rows=<b>{bets.length}</b>
              </>
            ) : (
              <>
                {' '}
                · cursor: id &lt; <b>{cursorVal === Infinity ? '∞' : cursorVal}</b>
              </>
            )}
          </span>
        </div>

        <div className="feed">
          {view.map((b) => (
            <BetRow key={b.id} bet={b} now={now} dup={dupIds.has(b.id)} />
          ))}
        </div>

        <div className="tally">
          {mode === 'cursor' || stable ? (
            <span className="badge stable">
              {mode === 'cursor' ? '0 — stable' : 'No drift yet'} ✓
            </span>
          ) : (
            <span className="badge drift">
              Offset drift: <b>{dupTotal}</b> duplicates · <b>{gapTotal}</b> gaps
            </span>
          )}
          {mode === 'cursor' && (
            <span className="page-meta mono">stable-key paging is immune to inserts</span>
          )}
        </div>

        {showDeepNote && (
          <div className="warn-note">
            deep offset ({offsetPage * PAGE_SIZE}+): many real backends (e.g. a GraphQL
            subgraph's <code>skip</code>) cap deep offset around here — cursor has no such
            ceiling.
          </div>
        )}

        <p className="caption">
          Offset fetches <code>slice(offset, offset+{PAGE_SIZE})</code> from a list that keeps
          growing — every insert shifts each later page down by one, so rows you already saw
          reappear (duplicates) and, paging back, rows slip between pages (gaps). Cursor fetches{' '}
          <code>id &lt; lastSeenId</code>, a stable key, so inserts above the cursor never move
          what you page through. Turn on <b>Fast</b> inserts, switch to <b>Offset</b>, and click
          Next/Prev to watch the tally climb — then switch to <b>Cursor</b>.
        </p>
      </div>
    </section>
  )
}
