import { useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { Dropdown } from '../../components/Dropdown'
import { Popover } from '../../components/Popover'
import { Icon } from '../../icons/Icon'
import type { IconName } from '../../icons/iconData'
import type { AvatarColor } from '../../components/Avatar'
import { AssigneeField, CoAssigneeField, CustomFieldsList, RightPanel, RightPanelSection, RightPanelTop, StatusField, TagsField } from '../../patterns/RightPanel'
import type { CustomFieldValue, TagOption } from '../../patterns/RightPanel'
import type { HomeStatus } from './homeData'

/** A person in the Assignee and Co-assignee lists. */
export type HomePerson = { value: string; label: string; color: AvatarColor }

/** Every tag that can be added, as in HOT's example panel. */
const TAG_OPTIONS: TagOption[] = [
  { value: 'finance', label: 'Finance', color: 'violet' },
  { value: 'billing', label: 'Billing', color: 'lightBlue' },
  { value: 'high', label: 'High', color: 'red' },
  { value: 'low', label: 'Low', color: 'green' },
]

/** A row of the right panel: [icon] [label] ... [value], with the panel's own classes (RightPanel.css). */
function Row({ icon, label, children, link }: { icon: IconName; label: string; children?: React.ReactNode; link?: boolean }) {
  return (
    <div className="hot-rp-field">
      <div className="hot-rp-field__label"><Icon name={icon} size={14} /><span title={label}>{label}</span></div>
      <div className={`hot-rp-field__value${link ? ' hot-rp-field__value--link' : ''}`}>{typeof children === 'string' ? <span className="hot-rp-field__text" title={children}>{children}</span> : children}</div>
    </div>
  )
}

/** The heading when the email is in more than one inbox (Figma "Container (Hiver)"): inbox name, "+N more", and a menu with Remove from shared inbox. */
function SharedHeading({ name, others, onRemove, onOpenInbox }: { name: string; others: string[]; onRemove?: () => void; onOpenInbox?: (inbox: string) => void }) {
  const [open, setOpen] = useState(false)
  const kebab = useRef<HTMLSpanElement>(null)
  // "+N more" opens the list of every inbox this email is in.
  const [listOpen, setListOpen] = useState(false)
  const chip = useRef<HTMLSpanElement>(null)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing2)', height: 28, marginTop: 'calc(-1 * var(--spacing10))', marginBottom: 'var(--spacing2)' }}>
      {/* Pulled up over the empty built-in title row, which only takes text. */}
      <span className="text-body-md-medium" style={{ color: 'var(--slateTextBody)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</span>
      <span ref={chip} style={{ display: 'inline-flex', flex: 'none' }}>
        <button type="button" className="text-body-sm-regular" aria-expanded={listOpen} aria-label={`In ${others.length + 1} inboxes`} onClick={() => setListOpen((o) => !o)} style={{ padding: '1px var(--spacing1)', border: 0, borderRadius: 'var(--radius4)', background: 'var(--blueSurfaceDefault)', color: 'var(--slateTextBody)', whiteSpace: 'nowrap', cursor: 'pointer', fontFamily: 'inherit' }}>+ {others.length} more</button>
      </span>
      <Popover open={listOpen} onClose={() => setListOpen(false)} anchorRef={chip}>
        {/* Centred under the chip: the popover opens at the chip's left edge, so shift by half the list's width less half the chip's. */}
        <div style={{ transform: `translateX(calc(-50% + ${(chip.current?.offsetWidth ?? 0) / 2}px))` }}>
          <Dropdown options={[name, ...others].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((label) => ({ value: label, label }))} onChange={(v: string | string[]) => { setListOpen(false); if (typeof v === 'string' && v !== name) onOpenInbox?.(v) }} />
        </div>
      </Popover>
      <span style={{ flex: 1 }} />
      <span ref={kebab} style={{ display: 'inline-flex' }}><Button iconOnly size="xs" variant="ghost" aria-label="More actions" aria-expanded={open} onClick={() => setOpen((o) => !o)}><Icon name="vmore" size={14} /></Button></span>
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={kebab} placement="bottom-end">
        <Dropdown options={[{ value: 'remove', label: 'Remove from shared inbox' }]} onChange={() => { setOpen(false); onRemove?.() }} />
      </Popover>
    </div>
  )
}

export type HomeRightPanelProps = {
  /** The inbox of the open conversation, shown as the panel heading. */
  inboxName: string
  coAssignee: boolean
  customFields: CustomFieldValue[]
  contact?: { name: string; email?: string }
  status: HomeStatus
  onStatusChange: (status: HomeStatus) => void
  /** Shared email only: whether the signed-in user follows the open conversation. Leave out to hide Follow. */
  following?: boolean
  onFollowChange?: (following: boolean) => void
  /** Follow or Unfollow is being saved. */
  followBusy?: boolean
  /** The last Follow or Unfollow failed: the old state stays, with Retry. */
  followError?: string
  /** Other inboxes that hold this same email. When there are any, the heading shows "+N more" and a menu to remove it from this inbox. */
  otherInboxes?: string[]
  onRemoveFromInbox?: () => void
  /** Opens this email's copy in another inbox, by the inbox's name. */
  onOpenInbox?: (inbox: string) => void
  people: HomePerson[]
  /** The follower roster, shown as a Followers row right under Co-assignee. Leave out to hide it. */
  followers?: React.ReactNode
  assignee: string
  onAssigneeChange: (value: string) => void
  coAssigneeValue: string
  onCoAssigneeChange: (value: string) => void
  /** The values of the tags on the conversation. */
  tags: string[]
  onTagsChange: (tags: string[]) => void
}

/** The right panel of the Home page: the inbox, Follow (shared email), Assignee, Status, Tags, then Contact, Account, Related and Custom fields. */
export function HomeRightPanel({ inboxName, coAssignee, customFields, contact, status, onStatusChange, following, onFollowChange, followBusy, followError, otherInboxes, onRemoveFromInbox, onOpenInbox, people, followers, assignee, onAssigneeChange, coAssigneeValue, onCoAssigneeChange, tags, onTagsChange }: HomeRightPanelProps) {
  return (
    <RightPanel aria-label="Details" tabs={[{ id: 'shared-inbox', label: 'Shared Inbox', icon: 'sminbox' }]} customizeWidgets>
      <RightPanelTop title={otherInboxes?.length ? '' : inboxName}>
        {otherInboxes && otherInboxes.length > 0 && <SharedHeading name={inboxName} others={otherInboxes} onRemove={onRemoveFromInbox} onOpenInbox={onOpenInbox} />}
        {following !== undefined && (
          <Row icon="view2" label="Follow">
            <Button size="xs" variant={following ? 'secondary-filled' : 'secondary'} disabled={followBusy} iconLeft={<Icon name="view2" size={16} />} aria-pressed={following} onClick={() => onFollowChange?.(!following)}>
              {followBusy ? (following ? 'Unfollowing…' : 'Following…') : following ? 'Unfollow' : 'Follow'}
            </Button>
          </Row>
        )}
        {following !== undefined && followError && (
          // Figma "Container (Following Conversations)": the button stays enabled and is the retry, so there is no separate Retry.
          <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing2)', marginBottom: 'var(--spacing1)', color: 'var(--errorTextBody)' }}>
            <Icon name="alerttriangle" size={14} />
            <span className="text-body-sm-regular" style={{ flex: 1 }}>{followError}</span>
          </div>
        )}
        <AssigneeField people={people} value={assignee} onChange={onAssigneeChange} />
        {coAssignee && <CoAssigneeField people={people} value={coAssigneeValue} onChange={onCoAssigneeChange} />}
        {followers}
        <StatusField value={status} onChange={onStatusChange} />
        <TagsField options={TAG_OPTIONS} value={tags} onChange={onTagsChange} />
      </RightPanelTop>

      <RightPanelSection id="contact" title="Contact" icon="contact" defaultExpanded>
        <Row icon="user" label="Name">{contact?.name ?? ''}</Row>
        <Row icon="mailbox" label="Email">{contact?.email ?? ''}</Row>
        <Row icon="building" label="Account">Google</Row>
        <Row icon="previousconversations" label="Conversations" link>60</Row>
      </RightPanelSection>

      <RightPanelSection id="account" title="Account" icon="building">
        <Row icon="building" label="Name">Lumon Industries</Row>
        <Row icon="user" label="Owner">Mark Scout</Row>
        <Row icon="previousconversations" label="Conversations" link>112</Row>
      </RightPanelSection>

      <RightPanelSection id="related" title="Related conversations" icon="previousconversations">
        <Row icon="mailbox" label="Last email">Yesterday</Row>
        <Row icon="flag" label="Open">3</Row>
      </RightPanelSection>

      <RightPanelSection id="custom" title="Custom fields" icon="text" defaultExpanded>
        <CustomFieldsList fields={customFields} />
      </RightPanelSection>
    </RightPanel>
  )
}
