import { useRef, useState } from 'react'
import { Avatar } from '../../components/Avatar'
import type { AvatarColor } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { Checkbox } from '../../components/Checkbox'
import { Dropdown } from '../../components/Dropdown'
import type { DropdownOption } from '../../components/Dropdown'
import { Input } from '../../components/Input'
import { Modal } from '../../components/Modal'
import { Popover } from '../../components/Popover'
import { Tabs } from '../../components/Tabs'
import { Tooltip } from '../../components/Tooltip'
import { Icon } from '../../icons/Icon'
import { ModalOverlay } from './ModalOverlay'
import './FollowersRoster.css'

/** A teammate who can follow a conversation. `inboxes` are the keys of the shared inboxes they can access. */
export type Teammate = { id: string; name: string; color: AvatarColor; inboxes: string[] }

export type FollowersProps = {
  /** Everyone following, by teammate id, in the order they followed. */
  followers: string[]
  /** The signed-in user's id. */
  me: string
  teammates: Teammate[]
  /** The open conversation's inbox key: only teammates with access to it can be picked. */
  inboxKey: string
  /** Adds a follower (the signed-in user is a self-follow). */
  onAdd: (id: string) => void
  /** Removes a follower (the signed-in user is an unfollow). */
  onRemove: (id: string) => void
  /** Teammates the signed-in user added to this conversation, for the "Added by" line. */
  addedByMe?: string[]
}

const nameOf = (t: Teammate, me: string) => (t.id === me ? `${t.name} (you)` : t.name)

/**
 * The member list, as the Co-assignee dropdown but multi-select: a search box, then a row per teammate with their avatar,
 * name and a checkbox on the right. Only teammates with access to the inbox are listed. (HOT's Dropdown puts the checkbox
 * where the avatar goes, so the rows are built from Avatar and Checkbox here.)
 */
function FollowersPicker({ followers, me, teammates, inboxKey, onAdd, onRemove, addedByMe = [] }: FollowersProps) {
  const locked = (id: string) => followers.includes(id) && id !== me && !addedByMe.includes(id)
  const options: DropdownOption[] = teammates.filter((t) => t.inboxes.includes(inboxKey)).map((t) => ({
    value: t.id, label: nameOf(t, me), color: t.color,
    // A real checkbox on the right; the row takes the click. When it can't be changed, hovering it says why.
    trailing: <span style={{ display: 'inline-flex', pointerEvents: 'none' }}><Checkbox checked={followers.includes(t.id)} disabled={locked(t.id)} onChange={() => undefined} tabIndex={-1} aria-hidden="true" /></span>,
    // You can only remove followers you added (and yourself); hovering the row says why.
    disabled: locked(t.id),
    tooltip: 'You can only remove followers you added.',
  }))
  const toggle = (id: string) => (followers.includes(id) ? onRemove(id) : onAdd(id))
  return (
    <Dropdown className="fc-roster" variant="avatar" title="Followers" subtitle="Add users who have inbox access. They'll see this in their Following tab." searchable searchPlaceholder="Search member"
      options={options} value={followers} onChange={(v) => toggle(String(v))} />
  )
}

/** Up to three stacked avatars, the first follower's name and "+N" for the rest; "None" with no followers. */
function FollowersSummary({ followers, me, teammates }: Pick<FollowersProps, 'followers' | 'me' | 'teammates'>) {
  const people = followers.map((id) => teammates.find((t) => t.id === id)).filter((t): t is Teammate => !!t)
  if (people.length === 0) return <><Icon name="user" size={14} /><span className="hot-rp-select__text">None</span></>
  return (
    <>
      <span style={{ display: 'inline-flex', flex: 'none' }}>
        {people.slice(0, 3).map((t, i) => (
          <span key={t.id} style={{ display: 'inline-flex', marginLeft: i ? -4 : 0, borderRadius: '50%', boxShadow: '0 0 0 1px var(--slateSurfaceWhite)' }}>
            <Avatar initial={t.name} color={t.color} size="small" />
          </span>
        ))}
      </span>
      {/* The name only takes its own width, so "+N" sits right after it. */}
      <span className="hot-rp-select__text" style={{ flex: '0 1 auto' }}>{nameOf(people[0], me)}</span>
      {people.length > 1 && <span className="text-body-md-regular" style={{ flex: 'none', color: 'var(--slateTextTitle)' }}>+{people.length - 1}</span>}
    </>
  )
}

/** The right-panel placement: a Followers row right under Co-assignee, styled like it, opening the multi-select. */
export function FollowersField(props: FollowersProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <div className="hot-rp-field">
      <div className="hot-rp-field__label"><Icon name="team" size={14} /><span>Followers</span></div>
      {/* The list lines up with the right edge of the value, so it stays inside the panel. */}
      <div ref={ref} className="hot-rp-field__value hot-rp-field__value--select">
        <span style={{ display: 'flex', flex: 1, minWidth: 0 }}>
          <button type="button" className="hot-rp-select" style={{ width: '100%' }} aria-haspopup="listbox" aria-expanded={open} aria-label={`Followers: ${props.followers.length}`} onClick={() => setOpen((o) => !o)}>
            <FollowersSummary {...props} />
            {/* The chevron box, as on Assignee and Co-assignee (shows on hover and while open). */}
            <span className="hot-rp-select__chevron" aria-hidden="true" style={{ marginLeft: 'auto' }}><Icon name="chevrondown" size={14} /></span>
          </button>
        </span>
        <Popover open={open} onClose={() => setOpen(false)} anchorRef={ref} placement="bottom-end">
          <FollowersPicker {...props} />
        </Popover>
      </div>
    </div>
  )
}

/**
 * The "Manage followers" popup, opened from the ⋮ menu. Ticks are a draft: Save applies them, Cancel, Escape or a click outside
 * drops them.
 */
export function FollowersModal({ followers, me, teammates, inboxKey, onAdd, onRemove, addedByMe = [], onSaved, onClose }: FollowersProps & { onSaved?: (added: string[], removed: string[]) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(followers)
  const [query, setQuery] = useState('')
  const locked = (id: string) => followers.includes(id) && id !== me && !addedByMe.includes(id)
  const everyone = teammates.filter((t) => t.inboxes.includes(inboxKey))
  const people = everyone.filter((t) => nameOf(t, me).toLowerCase().includes(query.trim().toLowerCase()))
  // As tall as the full list (36px rows, 2px apart), up to 8 rows, then it scrolls. Searching doesn't change it.
  const listHeight = Math.min(everyone.length, 8) * 38 - 2
  const added = draft.filter((id) => !followers.includes(id))
  const removed = followers.filter((id) => !draft.includes(id))
  const toggle = (id: string) => setDraft((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  return (
    <ModalOverlay onClose={onClose}>
      <Modal
        title="Manage followers"
        className="fc-manage-modal"
        onClose={onClose}
        actions={<>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={added.length + removed.length === 0} onClick={() => { added.forEach(onAdd); removed.forEach(onRemove); onSaved?.(added, removed); onClose() }}>Save</Button>
        </>}
      >
        <div className="fc-manage">
          <p className="fc-manage__note">Add users who have inbox access. They'll see this in their Following tab.</p>
          <Input search size="sm" fullWidth autoFocus placeholder="Search member" aria-label="Search member" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div role="group" aria-label="Followers" className="fc-manage__list" style={{ height: listHeight }}>
            {people.length === 0 && <p className="fc-picker__empty">No members found</p>}
            {people.map((t) => {
              const row = (
                <label className={`fc-picker__row${locked(t.id) ? ' is-locked' : ''}`}>
                  <Checkbox checked={draft.includes(t.id)} disabled={locked(t.id)} onChange={() => toggle(t.id)} aria-label={nameOf(t, me)} />
                  <span className="fc-picker__name">{nameOf(t, me)}</span>
                </label>
              )
              // You can only remove followers you added (and yourself); hovering the row says why.
              return <div key={t.id} className="fc-manage__item">{locked(t.id) ? <Tooltip content="You can only remove followers you added." placement="top" portal>{row}</Tooltip> : row}</div>
            })}
          </div>
        </div>
      </Modal>
    </ModalOverlay>
  )
}

export type PriorityStyle = 'line' | 'info'

/** Prototype only: a floating control at the bottom right that switches how a prioritised email says why. */
export function PriorityStyleSwitch({ value, onChange }: { value: PriorityStyle; onChange: (v: PriorityStyle) => void }) {
  return (
    <div style={{ position: 'fixed', right: 80, bottom: 20, zIndex: 50, display: 'flex', alignItems: 'center', gap: 'var(--spacing2)', padding: 'var(--spacing1) var(--spacing1) var(--spacing1) var(--spacing3)', border: '1px solid var(--slateBorderMild)', borderRadius: 'var(--radius8)', background: 'var(--slateSurfaceWhite)', boxShadow: '0 4px 12px color-mix(in srgb, var(--slateTextTitle) 12%, transparent)' }}>
      <span className="text-body-sm-medium" style={{ color: 'var(--slateTextBody)', whiteSpace: 'nowrap' }}>Prioritised reason</span>
      <Tabs variant="filled" tabs={[{ value: 'line', label: 'Line in thread' }, { value: 'info', label: 'Info on tag' }]} value={value} onChange={(v: string) => onChange(v as PriorityStyle)} />
    </div>
  )
}
