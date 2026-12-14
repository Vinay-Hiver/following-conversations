import { useRef, useState } from 'react'
import { Avatar } from '../../components/Avatar'
import type { AvatarColor } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { Checkbox } from '../../components/Checkbox'
import { Input } from '../../components/Input'
import { Popover } from '../../components/Popover'
import { Tabs } from '../../components/Tabs'
import { Tooltip } from '../../components/Tooltip'
import { Icon } from '../../icons/Icon'
import './FollowersRoster.css'

/** A teammate who can follow a conversation. `inboxes` are the keys of the shared inboxes they can access. */
export type Teammate = { id: string; name: string; color: AvatarColor; inboxes: string[] }

/** Where the roster shows: a dropdown from the conversation toolbar, or a section in the right panel. */
export type RosterPlacement = 'toolbar' | 'panel'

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
}

const nameOf = (t: Teammate, me: string) => (t.id === me ? `${t.name} (you)` : t.name)

/**
 * The member list, as the Co-assignee dropdown but multi-select: a search box, then a row per teammate with their avatar,
 * name and a checkbox on the right. Only teammates with access to the inbox are listed. (HOT's Dropdown puts the checkbox
 * where the avatar goes, so the rows are built from Avatar and Checkbox here.)
 */
function FollowersPicker({ followers, me, teammates, inboxKey, onAdd, onRemove }: FollowersProps) {
  const [query, setQuery] = useState('')
  const eligible = teammates.filter((t) => t.inboxes.includes(inboxKey) && nameOf(t, me).toLowerCase().includes(query.trim().toLowerCase()))
  const toggle = (id: string) => (followers.includes(id) ? onRemove(id) : onAdd(id))
  return (
    <div role="listbox" aria-multiselectable="true" aria-label="Followers" className="fc-picker">
      <div className="fc-picker__search"><Input search size="sm" fullWidth placeholder="Search member" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus /></div>
      <div className="fc-picker__list">
        {eligible.length === 0 && <p className="fc-picker__empty">No members found</p>}
        {eligible.map((t) => (
          <label key={t.id} role="option" aria-selected={followers.includes(t.id)} className="fc-picker__row">
            <Avatar initial={t.name} color={t.color} />
            <span className="fc-picker__name">{nameOf(t, me)}</span>
            <Checkbox checked={followers.includes(t.id)} onChange={() => toggle(t.id)} aria-label={nameOf(t, me)} />
          </label>
        ))}
      </div>
    </div>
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

/** The toolbar placement: the follower count, right beside the eye, opening the same multi-select. */
export function FollowersButton(props: FollowersProps & { tooltipPlacement: 'top' | 'bottom' }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const label = `${props.followers.length} ${props.followers.length === 1 ? 'follower' : 'followers'}`
  return (
    <>
      <Tooltip content={open ? undefined : label} placement={props.tooltipPlacement} portal>
        <span ref={ref} style={{ display: 'inline-flex' }}>
          <Button size="xs" variant={open ? 'secondary-filled' : 'ghost'} aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {props.followers.length}
          </Button>
        </span>
      </Tooltip>
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={ref} placement="bottom-end">
        <FollowersPicker {...props} />
      </Popover>
    </>
  )
}

/** Prototype only: a floating control at the bottom right that switches where the roster shows. */
export function RosterPlacementSwitch({ value, onChange }: { value: RosterPlacement; onChange: (v: RosterPlacement) => void }) {
  return (
    <div style={{ position: 'fixed', right: 80, bottom: 20, zIndex: 50, display: 'flex', alignItems: 'center', gap: 'var(--spacing2)', padding: 'var(--spacing1) var(--spacing1) var(--spacing1) var(--spacing3)', border: '1px solid var(--slateBorderMild)', borderRadius: 'var(--radius8)', background: 'var(--slateSurfaceWhite)', boxShadow: '0 4px 12px color-mix(in srgb, var(--slateTextTitle) 12%, transparent)' }}>
      <span className="text-body-sm-medium" style={{ color: 'var(--slateTextBody)', whiteSpace: 'nowrap' }}>Followers in</span>
      <Tabs variant="filled" tabs={[{ value: 'toolbar', label: 'Toolbar' }, { value: 'panel', label: 'Right panel' }]} value={value} onChange={(v: string) => onChange(v as RosterPlacement)} />
    </div>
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
