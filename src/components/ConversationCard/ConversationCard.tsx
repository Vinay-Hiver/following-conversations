import { useState } from 'react'
import type { HTMLAttributes, KeyboardEvent } from 'react'
import { Checkbox } from '../Checkbox'
import { SlaPill } from '../Sla'
import type { SlaKind, SlaStatus } from '../Sla'
import { Tag } from '../Tag'
import { Tooltip } from '../Tooltip'
import type { ChipColor } from '../Tag'
import { Icon } from '../../icons/Icon'
import type { IconName } from '../../icons/iconData'
import './ConversationCard.css'

/** The channels a conversation can come from. The same ids as the Sub-nav channels. */
export type ConversationChannel = 'email' | 'slack' | 'chat' | 'voice' | 'sms' | 'whatsapp'

const channelIcons: Record<ConversationChannel, IconName> = { email: 'mailbox', slack: 'slack', chat: 'chatinbox', voice: 'voice', sms: 'sms', whatsapp: 'whatsapp' }
/** Voice cards have no message line, so no reply arrow. Every other channel shows it when the latest message was sent. */
const noReplyArrow: ConversationChannel[] = ['voice']

export type ConversationCardTag = { label: string; color?: ChipColor; /** Icon shown before the label. */ icon?: IconName; /** Icon shown after the label. */ iconRight?: IconName; /** Shown in a tooltip when you hover the tag. */ tooltip?: string }
export type ConversationCardSla = { kind: SlaKind; status: SlaStatus }

export type ConversationCardProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onSelect'> & {
  /** Who the conversation is with: a name, an email or a phone number. */
  name: string
  /** The date or time of the latest message, for example `Nov 12`. */
  date: string
  /** The latest message or the email subject. One line, cut with an ellipsis. Voice cards ignore it and show the call line instead. */
  preview?: string
  /** Voice only: the second line reads "Incoming voice call started" or "Outgoing voice call started". */
  callDirection?: 'incoming' | 'outgoing'
  /** The channel the conversation came from. Sets the icon before the name. */
  channel?: ConversationChannel
  /** The latest message was sent from here, so a small reply arrow shows before it. When the latest message was received, the line shows its first line with no arrow. Not used for voice. */
  replied?: boolean
  /** The card of the conversation that is open: pale blue with a blue bar on the left. It has no hover state. */
  selected?: boolean
  /** An unread conversation: light grey, a blue dot before the date, and a medium-weight date and message. Selected cards keep the blue bar. */
  unread?: boolean
  /** SLA pills (first response time, resolution time) shown on the chips row. */
  sla?: ConversationCardSla[]
  /** Tags shown on the chips row after the SLA pills, for example a priority or a ticket number. */
  tags?: ConversationCardTag[]
  /** How many more tags there are than shown. Shown as "+N" at the end of the chips row. Only a count, it opens nothing. */
  moreCount?: number
  /** Whether the checkbox that replaces the channel icon is checked. Leave out to let the card keep track of it. */
  checked?: boolean
  /** Called when the checkbox is clicked. */
  onCheckedChange?: (checked: boolean) => void
  /** Storybook only: pins the hover state so it can be shown without interaction. */
  forceState?: 'hover' | 'icon-hover'
}

export function ConversationCard({
  name, date, preview, callDirection = 'incoming', channel = 'chat', replied, selected, unread, sla, tags, moreCount, checked, onCheckedChange,
  forceState, className, onClick, onKeyDown, ...rest
}: ConversationCardProps) {
  const [ownChecked, setOwnChecked] = useState(false)
  const isChecked = checked ?? ownChecked
  // Hovering the channel icon swaps it for a checkbox. A checked box stays visible.
  const line = channel === 'voice' ? (callDirection === 'outgoing' ? 'Outgoing voice call started' : 'Incoming voice call started') : preview
  const hasChips = !!sla?.length || !!tags?.length || !!moreCount

  const classes = ['hot-conv-card', selected && 'hot-conv-card--selected', unread && 'hot-conv-card--unread', className].filter(Boolean).join(' ')
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      e.currentTarget.click()
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      data-force-state={forceState === 'hover' ? 'hover' : undefined}
      className={classes}
      onClick={onClick}
      onKeyDown={onKey}
      {...rest}
    >
      <div className="hot-conv-card__main">
      <div className="hot-conv-card__title-row">
        <div className="hot-conv-card__who">
          {/* The icon swaps for a checkbox on hover (CSS, so a missed mouse-leave can never leave the box stuck on). A checked box stays. */}
          <span
            className={['hot-conv-card__lead', (isChecked || forceState === 'icon-hover') && 'hot-conv-card__lead--box'].filter(Boolean).join(' ')}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="hot-conv-card__lead-icon"><Icon name={channelIcons[channel]} size={16} /></span>
            <span className="hot-conv-card__lead-box">
              <Checkbox
                aria-label="Select conversation"
                checked={isChecked}
                onChange={(e) => {
                  setOwnChecked(e.target.checked)
                  onCheckedChange?.(e.target.checked)
                }}
              />
            </span>
          </span>
          <span className="hot-conv-card__name">{name}</span>
        </div>
        {unread && <span className="hot-conv-card__dot" role="img" aria-label="Unread" />}
        <span className="hot-conv-card__date">{date}</span>
      </div>
      <div className="hot-conv-card__preview-row">
        {replied && !noReplyArrow.includes(channel) && (
          <span className="hot-conv-card__reply" aria-label="You replied">
            <Icon name="reply" size={14} />
          </span>
        )}
        <span className="hot-conv-card__preview">{line}</span>
      </div>
      </div>
      {hasChips && (
        <div className="hot-conv-card__chips">
          {sla?.map((s) => <SlaPill key={s.kind} kind={s.kind} status={s.status} />)}
          {tags?.map((t) => {
            const tag = <Tag key={t.label} color={t.color} iconLeft={t.icon ? <Icon name={t.icon} size={14} /> : undefined} iconRight={t.iconRight ? <Icon name={t.iconRight} size={14} /> : undefined}>{t.label}</Tag>
            return t.tooltip ? <Tooltip key={t.label} content={<span style={{ display: 'block', maxWidth: 300, whiteSpace: 'normal', padding: 'var(--spacing1) 0' }}>{t.tooltip}</span>} placement="right" portal>{tag}</Tooltip> : tag
          })}
          {!!moreCount && <span className="hot-conv-card__more">+{moreCount}</span>}
        </div>
      )}
    </div>
  )
}
