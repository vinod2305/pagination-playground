import { useEffect, useMemo, useState } from 'react'
import { generateBets, makeNewerBet, relativeTime, type Bet } from './mockData'

const PAGE_SIZE = 4
const BASE_ROWS = 12 // small enough to see the whole server list at once
const ROW_H = 44 // must match .wl-row height in styles.css

type Mode = 'offset' | 'cursor'
type Present = 'paged' | 'infinite'

interface Page {
  label: string
  rows: Bet[]
}

// One compact row used in both the left (server) list and the right (fetched) list.
function WlRow({ bet, now, dup, isNew }: { bet: Bet; now: number; dup?: boolean; isNew?: boolean }) {
  return (
    <div className={`wl-row${dup ? ' dup' : ''}${isNew ? ' is-new' : ''}`} data-id={bet.id}>
      <span className="wl-id">#{bet.id}</span>
      <span className="wl-label">
        <b>{bet.asset}</b>
        <span className={`wl-dir ${bet.dir}`}>{bet.dir === 'UP' ? '▲' : '▼'} {bet.dir}</span>
        <span className="wl-amt">${bet.amount.toFixed(2)}</span>
      </span>
      {dup ? (
        <span className="wl-flag">duplicate — already seen</span>
      ) : (
        <span className="wl-time">{relativeTime(bet.ts, now)}</span>
      )}
    </div>
  )
}

export default function Act1() {
  const [serverList, setServerList] = useState<Bet[]>(() => generateBets(BASE_ROWS))
  const [mode, setMode] = useState<Mode>('offset')
  const [present, setPresent] = useState<Present>('paged')
  const [pages, setPages] = useState<Page[]>([])

  const [flashKey, setFlashKey] = useState(0) // bumps to re-flash the band on load
  const [animKey, setAnimKey] = useState(0) // bumps to replay the list "shift down"
  const [newId, setNewId] = useState<number | null>(null) // just-inserted row highlight

  const now = useMemo(() => Date.now(), [])

  // clear the "just inserted" highlight shortly after an insert
  useEffect(() => {
    if (newId === null) return
    const t = setTimeout(() => setNewId(null), 1100)
    return () => clearTimeout(t)
  }, [newId])

  const len = serverList.length

  // ---- where the NEXT query would land (derived purely from what's been fetched) ----
  const nextOffset = pages.length * PAGE_SIZE
  const lastPage = pages[pages.length - 1]
  const nextCursor = pages.length ? lastPage.rows[lastPage.rows.length - 1].id : Infinity

  let bandStart = -1
  let bandCount = 0
  let bandTag = ''
  if (mode === 'offset') {
    bandStart = nextOffset
    bandCount = Math.max(0, Math.min(PAGE_SIZE, len - nextOffset))
    bandTag = `OFFSET ${nextOffset} LIMIT ${PAGE_SIZE}`
  } else {
    const start = serverList.findIndex((b) => b.id < nextCursor)
    if (start !== -1) {
      bandStart = start
      bandCount = Math.min(PAGE_SIZE, len - start)
    }
    bandTag = pages.length ? `WHERE id < ${nextCursor} LIMIT ${PAGE_SIZE}` : `LIMIT ${PAGE_SIZE}`
  }
  const canLoad = bandCount > 0

  // ---- fetched view with per-row duplicate detection (in fetch order) ----
  const seen = new Set<number>()
  const decorated = pages.map((pg) => ({
    label: pg.label,
    rows: pg.rows.map((bet) => {
      const dup = seen.has(bet.id)
      if (!dup) seen.add(bet.id)
      return { bet, dup }
    }),
  }))
  const flat = decorated.flatMap((p) => p.rows)
  const dupCount = flat.filter((r) => r.dup).length

  // ---- actions ----
  function loadNext() {
    if (!canLoad) return
    const rows = serverList.slice(bandStart, bandStart + bandCount)
    setPages((p) => [...p, { label: bandTag, rows }])
    setFlashKey((k) => k + 1)
  }
  function prev() {
    setPages((p) => p.slice(0, -1))
    setFlashKey((k) => k + 1)
  }
  function insertBet() {
    const nb = makeNewerBet(serverList[0].id)
    setServerList((p) => [nb, ...p])
    setNewId(nb.id)
    setAnimKey((k) => k + 1)
  }
  function reset() {
    setPages([])
    setFlashKey((k) => k + 1)
  }
  function switchMode(m: Mode) {
    setMode(m)
    setPages([])
    setFlashKey((k) => k + 1)
  }

  const canPrev = pages.length > 0

  const offsetCap = mode === 'offset'
  const loadLabel = present === 'paged' ? 'Load next →' : 'Load more'

  return (
    <section className="act">
      <div className="act-tag">Act 1 · Correctness</div>
      <h2>Watch the query&rsquo;s window move over the data</h2>
      <p className="lede">
        On the left is the server&rsquo;s list, newest on top. The cyan box is exactly the rows the{' '}
        <b>next</b> query would return. Fetch a couple of pages, then <b>insert a bet</b> and load
        one more — offset pagination re-covers a row you already saw; cursor stays exact.
      </p>

      <div className="card">
        {/* ---- top control bar ---- */}
        <div className="controls">
          <div className="control">
            <span className="label">Strategy</span>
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
            <span className="label">Presentation</span>
            <div className="segmented">
              <button
                className={present === 'paged' ? 'active' : ''}
                onClick={() => setPresent('paged')}
              >
                Paged
              </button>
              <button
                className={present === 'infinite' ? 'active' : ''}
                onClick={() => setPresent('infinite')}
              >
                Infinite scroll
              </button>
            </div>
          </div>

          <div className="control">
            <span className="label">Reset</span>
            <button className="btn" onClick={reset} disabled={pages.length === 0}>
              ↺ Clear fetched
            </button>
          </div>
        </div>

        {/* ---- two columns ---- */}
        <div className="a1-cols">
          {/* LEFT — the server's list, with the moving window */}
          <div className="a1-col">
            <div className="col-head">
              <div className="col-title">The data <span className="col-sub">· the server&rsquo;s list</span></div>
              <div className="col-note mono">{len} rows · newest on top</div>
            </div>

            <div className="wl-viewport" style={{ height: len * ROW_H }}>
              <div className="wl-clip" style={{ height: len * ROW_H }}>
                <div className="wl-rows" key={animKey}>
                  {serverList.map((b) => (
                    <WlRow key={b.id} bet={b} now={now} isNew={b.id === newId} />
                  ))}
                </div>
              </div>

              {canLoad && (
                <>
                  <div
                    className="band"
                    key={`band-${flashKey}`}
                    style={{ top: bandStart * ROW_H, height: bandCount * ROW_H }}
                  />
                  <div
                    className="band-tag mono"
                    style={{ top: bandStart * ROW_H + (bandCount * ROW_H) / 2 }}
                  >
                    {bandTag}
                  </div>
                </>
              )}
            </div>

            <div className="col-actions">
              <button className="btn insert" onClick={insertBet}>
                + Insert a bet
              </button>
              <span className="col-hint mono">prepends a new highest id</span>
            </div>

            <p className="col-caption">
              {mode === 'offset' ? (
                <>
                  Offset asks for rows <b>by position</b>: &ldquo;give me rows {nextOffset + 1}&ndash;
                  {nextOffset + PAGE_SIZE}.&rdquo; Insert a bet on top and position {nextOffset + 1} now
                  points to a <b>different</b> row.
                </>
              ) : (
                <>
                  Cursor asks for rows <b>after a stable id</b>: &ldquo;give me rows with{' '}
                  <code>id &lt; {nextCursor === Infinity ? '∞' : nextCursor}</code>.&rdquo; New rows on
                  top don&rsquo;t move id {nextCursor === Infinity ? '∞' : nextCursor}.
                </>
              )}
            </p>
          </div>

          {/* RIGHT — what you've fetched */}
          <div className="a1-col">
            <div className="col-head">
              <div className="col-title">
                What you&rsquo;ve fetched <span className="col-sub">· in the order you got it</span>
              </div>
              <div className="col-note mono">{flat.length} rows</div>
            </div>

            <div className="fetched">
              {flat.length === 0 ? (
                <div className="fetched-empty mono">
                  Nothing yet. Click <b>{loadLabel}</b> below.
                </div>
              ) : present === 'paged' ? (
                decorated.map((pg, i) => (
                  <div className="fetch-page" key={i}>
                    <div className="fetch-page-head mono">
                      Page {i + 1} <span className="q">{pg.label}</span>
                    </div>
                    {pg.rows.map((r, j) => (
                      <WlRow key={`${i}-${j}`} bet={r.bet} now={now} dup={r.dup} />
                    ))}
                  </div>
                ))
              ) : (
                <div className="fetch-flat">
                  {flat.map((r, i) => (
                    <WlRow key={i} bet={r.bet} now={now} dup={r.dup} />
                  ))}
                </div>
              )}
            </div>

            <div className="col-actions">
              {present === 'paged' && (
                <button className="btn" onClick={prev} disabled={!canPrev}>
                  ← Prev
                </button>
              )}
              <button className="btn accent-btn" onClick={loadNext} disabled={!canLoad}>
                {loadLabel}
              </button>
              {dupCount > 0 ? (
                <span className="badge drift">
                  {dupCount} duplicate{dupCount > 1 ? 's' : ''} — offset re-fetched seen rows
                </span>
              ) : (
                <span className="badge stable">no duplicates ✓</span>
              )}
            </div>

            <p className="col-caption">
              A row whose id already arrived is flagged <span className="danger">red</span>. Same
              underlying data whether you show it as <b>pages</b> or an <b>infinite feed</b> — the bug
              is in the fetch <b>strategy</b>, not the presentation.
            </p>
          </div>
        </div>

        <p className="caption">
          Do this: <b>{loadLabel}</b> twice → <b>+ Insert a bet</b> (the whole list slides down one
          row) → <b>{loadLabel}</b> once more. In <b>Offset</b>{offsetCap ? '' : ''} the box stayed at
          the same <b>position</b>, so it now re-covers a row already on the right — a duplicate. In{' '}
          <b>Cursor</b> the box is anchored to <code>id &lt; lastSeen</code>, so the insert changes
          nothing and it continues cleanly. Prepending new items causes <b>duplicates</b>; deletions
          or mid-list inserts cause the mirror-image problem (skips).
        </p>
      </div>
    </section>
  )
}
