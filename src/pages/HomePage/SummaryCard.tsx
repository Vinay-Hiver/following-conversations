import { Icon } from '../../icons/Icon'
import summaryIcon from './summary-icon.svg'

/** Prototype: the Generate summary card under the subject, plus the "Prioritised because" line for prioritized emails. Display only. */
export function SummaryCard({ reason }: { firstMessage?: string; reason?: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing2)', padding: 'var(--spacing2) var(--spacing2) var(--spacing3)', background: 'var(--slateSurfaceWhite)', borderBottom: '1px solid var(--slateBorderMild)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing2)', border: '1px solid var(--slateBorderMild)', borderRadius: 'var(--radius3, 12px)', background: 'var(--slateSurfaceWhite)', padding: 'var(--spacing3) var(--spacing4)', font: 'var(--text-body-md-regular)', color: 'var(--slateTextBody)' }}>
        <img src={summaryIcon} width={14} height={14} alt="" />
        <span>Generate summary</span>
      </div>
      {reason && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing2)', padding: '0 var(--spacing1)', font: 'var(--text-body-sm-regular)', color: 'var(--slateTextSubtle)' }}>
          <Icon name="ai" size={14} />
          <span>Prioritised because {reason}</span>
        </div>
      )}
    </div>
  )
}
