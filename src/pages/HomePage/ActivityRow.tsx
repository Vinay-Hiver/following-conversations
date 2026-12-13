import { useState } from 'react'
import { Icon } from '../../icons/Icon'
import type { IconName } from '../../icons/iconData'
import './ActivityRow.css'

/** One internal activity event in a conversation thread: Follow, Unfollow or a status change. */
export type ThreadActivity = {
  id: string
  /** What changed, so a group can sum it up ("Status changed 2 times"). */
  kind?: 'follow' | 'status'
  icon: IconName
  text: string
  time: string
  /** How many messages the thread had when it happened, so the row sits right after that message. */
  after: number
}

const kindOf = (r: ThreadActivity) => r.kind ?? (/follow/i.test(r.text) ? 'follow' : 'status')
const SUMMARY: Record<'follow' | 'status', (n: number) => string> = {
  follow: (n) => (n === 1 ? 'Following changed' : `Following changed ${n} times`),
  status: (n) => (n === 1 ? 'Status changed' : `Status changed ${n} times`),
}

/**
 * The activity between two messages, as one group (as in the activity-notes prototype).
 * One event shows as its own row. More fold into a summary line ("Status changed 2 times, following changed")
 * with "See more"; opened, it lists every event with "See less". The time shows on hover.
 */
export function ActivityGroup({ rows }: { rows: ThreadActivity[] }) {
  const [open, setOpen] = useState(false)
  if (rows.length === 0) return null
  const row = (r: ThreadActivity) => (
    <div key={r.id} className="fc-activity__row">
      <Icon name={r.icon} size={14} />
      <p>{r.text}</p>
      <span className="fc-activity__time">{r.time}</span>
    </div>
  )
  const toggle = (label: string) => (
    // A text link, as in the activity-notes prototype (HOT has no link button).
    <button type="button" className="fc-activity__more" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{label}</button>
  )
  if (rows.length === 1) return <div className="fc-activity">{row(rows[0])}</div>
  if (open) return <div className="fc-activity">{rows.map(row)}{toggle('See less')}</div>
  const counts: { kind: 'follow' | 'status'; n: number }[] = []
  rows.forEach((r) => {
    const k = kindOf(r)
    const c = counts.find((x) => x.kind === k)
    if (c) c.n += 1
    else counts.push({ kind: k, n: 1 })
  })
  const lead = counts.map((c, i) => { const t = SUMMARY[c.kind](c.n); return i === 0 ? t : t.charAt(0).toLowerCase() + t.slice(1) }).join(', ')
  return (
    <div className="fc-activity">
      <div className="fc-activity__row fc-activity__row--summary">
        <Icon name="layering" size={14} />
        <p>{lead}</p>
        {toggle('See more')}
      </div>
    </div>
  )
}
