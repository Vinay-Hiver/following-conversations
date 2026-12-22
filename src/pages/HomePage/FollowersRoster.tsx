import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Avatar } from '../../components/Avatar'
import type { AvatarColor } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { Checkbox } from '../../components/Checkbox'
import { Dropdown } from '../../components/Dropdown'
import type { DropdownOption } from '../../components/Dropdown'
import { Popover } from '../../components/Popover'
import { Tabs } from '../../components/Tabs'
import { Tooltip } from '../../components/Tooltip'
import { Icon } from '../../icons/Icon'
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
    <Dropdown className="fc-roster" variant="avatar" title="Followers" subtitle="Only showing teammates with inbox access. They'll see this in their Following tab." searchable searchPlaceholder="Search member"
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
 * The Follow control in a conversation's top bar: one bordered container holding the eye and the follower count.
 * The eye follows or unfollows you in one click; the count opens the roster (so does "Manage followers" in the ⋮ menu).
 */
export function FollowControl({ following, busy, onToggle, open, onOpenChange, tooltipPlacement, icon, ...rosterProps }: FollowersProps & {
  following: boolean; busy?: boolean; onToggle: () => void; open: boolean; onOpenChange: (open: boolean) => void; tooltipPlacement: 'top' | 'bottom'; icon: ReactNode
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const boxRef = useRef<HTMLSpanElement>(null)
  const label = `${rosterProps.followers.length} ${rosterProps.followers.length === 1 ? 'follower' : 'followers'}`
  return (
    <>
      <span ref={boxRef} className="fc-follow">
        <Tooltip content={following ? 'Unfollow conversation' : 'Follow conversation'} placement={tooltipPlacement} portal>
          <Button iconOnly variant={following ? 'secondary-filled' : 'ghost'} size="xs" disabled={busy} aria-label={following ? 'Unfollow conversation' : 'Follow conversation'} aria-pressed={following} onClick={onToggle}>{icon}</Button>
        </Tooltip>
        {/* No followers: just the eye. The count (and the way into the roster from it) shows once someone follows. */}
        {rosterProps.followers.length > 0 && (
          <>
            <span className="fc-follow__divider" aria-hidden="true" />
            {/* The roster opens from the left edge of the count; no tooltip while it is open. */}
            <span ref={ref} className="fc-follow__count">
              {(() => {
                const count = <Button size="xs" variant={open ? 'secondary-filled' : 'ghost'} aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={() => onOpenChange(!open)}>{rosterProps.followers.length}</Button>
                return open ? count : <Tooltip content={label} placement={tooltipPlacement} portal>{count}</Tooltip>
              })()}
            </span>
          </>
        )}
      </span>
      <Popover open={open} onClose={() => onOpenChange(false)} anchorRef={rosterProps.followers.length > 0 ? ref : boxRef} placement="bottom-start">
        <FollowersPicker {...rosterProps} />
      </Popover>
    </>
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
