import type { CSSProperties } from 'react'
import type { Bet } from './mockData'
import { relativeTime } from './mockData'

interface Props {
  bet: Bet
  now: number
  dup?: boolean
  style?: CSSProperties
}

export default function BetRow({ bet, now, dup, style }: Props) {
  return (
    <div className={`row${dup ? ' dup' : ''}`} style={style} data-row data-id={bet.id}>
      <span className="rid">#{bet.id}</span>
      <span className="asset">{bet.asset}</span>
      <span className={`dir ${bet.dir}`}>{bet.dir === 'UP' ? '▲' : '▼'} {bet.dir}</span>
      <span className="amt">${bet.amount.toFixed(2)}</span>
      <span className="user">
        {bet.user} · {relativeTime(bet.ts, now)}
      </span>
      <span className={`result ${bet.result}`}>{bet.result}</span>
    </div>
  )
}
