import { useEffect } from 'react'
import type { ReactNode } from 'react'

/** Prototype only: HOT's Modal is just the dialog box, so this puts it in a dimmed, centred overlay. A click outside or Escape closes it. */
export function ModalOverlay({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div role="presentation" style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <style>{`@keyframes fc-modal-dim { from { opacity: 0 } to { opacity: 0.4 } } @keyframes fc-modal-in { from { opacity: 0; transform: scale(0.96) } to { opacity: 1; transform: none } } @media (prefers-reduced-motion: reduce) { .fc-modal-dim, .fc-modal-in { animation: none !important } }`}</style>
      <div className="fc-modal-dim" aria-hidden="true" onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'var(--slateTextTitle)', opacity: 0.4, animation: 'fc-modal-dim 200ms cubic-bezier(0.16, 1, 0.3, 1)' }} />
      <div className="fc-modal-in" style={{ position: 'relative', animation: 'fc-modal-in 280ms cubic-bezier(0.16, 1, 0.3, 1)' }}>{children}</div>
    </div>
  )
}
