// All data here is SIMULATED client-side. There is no backend.

export type Asset = 'BTC' | 'ETH' | 'BNB' | 'MATIC'
export type Dir = 'UP' | 'DOWN'
export type Result = 'WON' | 'LOST'

export interface Bet {
  id: number // monotonic, newest = highest
  asset: Asset
  dir: Dir
  amount: number
  user: string // short pseudo-address
  ts: number
  result: Result
}

const ASSETS: Asset[] = ['BTC', 'ETH', 'BNB', 'MATIC']
const HEX = '0123456789abcdef'

// A tiny seeded PRNG (mulberry32) so datasets are deterministic per run.
function mulberry32(seed: number) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(0x9e3779b9)

function pseudoAddress(r: number): string {
  // Build a short 0x…abcd style pseudo-address.
  let head = ''
  let tail = ''
  let x = Math.floor(r * 0xffffffff)
  for (let i = 0; i < 4; i++) {
    head += HEX[x & 0xf]
    x >>= 4
  }
  let y = Math.floor((r * 7919) % 0xffff)
  for (let i = 0; i < 4; i++) {
    tail += HEX[y & 0xf]
    y >>= 4
  }
  return `0x${head}…${tail}`
}

/**
 * Build a single bet with a given id. `now` anchors the timestamp so that
 * higher ids are more recent.
 */
function makeBet(id: number, now: number): Bet {
  const r = rand()
  const asset = ASSETS[Math.floor(rand() * ASSETS.length)]
  const dir: Dir = rand() > 0.5 ? 'UP' : 'DOWN'
  const amount = Math.round((5 + rand() * 995) * 100) / 100
  const result: Result = rand() > 0.5 ? 'WON' : 'LOST'
  // Older ids get older timestamps (roughly one every few seconds).
  const ts = now - (1_000_000 - id) * 3200 - Math.floor(rand() * 2000)
  return { id, asset, dir, amount, user: pseudoAddress(r), ts, result }
}

/**
 * Generate `count` bets. Returns them NEWEST-FIRST (highest id at index 0),
 * matching how a "recent bets" feed reads. Ids run from `count` down to 1.
 */
export function generateBets(count: number): Bet[] {
  const now = Date.now()
  const out: Bet[] = new Array(count)
  for (let i = 0; i < count; i++) {
    const id = count - i // index 0 => highest id (newest)
    out[i] = makeBet(id, now)
  }
  return out
}

/**
 * Create a single fresh bet whose id is `prevMaxId + 1` — used by the live
 * insert loop to PREPEND a newer bet to the top of the feed.
 */
export function makeNewerBet(prevMaxId: number): Bet {
  return makeBet(prevMaxId + 1, Date.now())
}

export function relativeTime(ts: number, now: number): string {
  const s = Math.max(0, Math.floor((now - ts) / 1000))
  if (s < 60) return `${s}s ago`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  return `${d}d ago`
}
