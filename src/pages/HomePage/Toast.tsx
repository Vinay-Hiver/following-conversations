import { useEffect, useState } from 'react'
import { Icon } from '../../icons/Icon'
import './Toast.css'

export type ToastItem = { id: string; text: string }

const STAY = 5000
const LEAVE = 200

function ToastView({ item, onDone }: { item: ToastItem; onDone: (id: string) => void }) {
  const [leaving, setLeaving] = useState(false)
  // Stays for 5s, then slides out; the close icon does the same straight away.
  useEffect(() => {
    if (leaving) { const t = window.setTimeout(() => onDone(item.id), LEAVE); return () => window.clearTimeout(t) }
    const t = window.setTimeout(() => setLeaving(true), STAY)
    return () => window.clearTimeout(t)
  }, [leaving, item.id, onDone])
  return (
    <div className={`fc-toast${leaving ? ' fc-toast--out' : ''}`} role="status">
      <p className="fc-toast__text">{item.text}</p>
      <button type="button" className="fc-toast__close" aria-label="Close" onClick={() => setLeaving(true)}><Icon name="close" size={14} /></button>
    </div>
  )
}

/** Toast notifications at the bottom left of the screen. */
export function Toasts({ items, onDone }: { items: ToastItem[]; onDone: (id: string) => void }) {
  return <div className="fc-toasts">{items.map((t) => <ToastView key={t.id} item={t} onDone={onDone} />)}</div>
}
