import { useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { Activity } from 'lucide-react'
import { Dropdown } from '../../components/Dropdown'
import type { DropdownOption } from '../../components/Dropdown'
import { Popover } from '../../components/Popover'
import { Icon } from '../../icons/Icon'
import { FollowIcon, UnfollowIcon } from './FollowIcons'
import './ConversationMenu.css'

// The rows of the ⋮ menu, as in the activity-notes prototype: Chat, WhatsApp, SMS and Slack have only these two.
// In this prototype picking one only closes the menu. "Hide activity" has no HOT icon, so it uses lucide's (prototype only).
const OPTIONS: DropdownOption[] = [
  { value: 'hide-notes', label: 'Hide notes', icon: 'note' },
  { value: 'hide-activity', label: 'Hide activity', leading: <span className="hot-list-el hot-list-icon"><Activity size={14} /></span> },
]

const NEW_TAB: DropdownOption = { value: 'open-new-tab', label: 'Open in new tab', icon: 'newtab' }
const MANAGE: DropdownOption = { value: 'manage-followers', label: 'Manage followers', icon: 'team' }

/** Follow or Unfollow for the open conversation. */
export type FollowAction = { following: boolean; onToggle: () => void }

/** The ⋮ menu at the top right of a conversation, on every channel. Follow sits right above Manage followers, which shows how many people follow (nothing at 0). */
export function ConversationMenu({ follow, followerCount = 0, onManageFollowers, email }: { follow?: FollowAction; followerCount?: number; onManageFollowers?: () => void; email?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const followers: DropdownOption[] = [
    ...(follow ? [{ value: 'follow', label: follow.following ? 'Unfollow conversation' : 'Follow conversation', leading: <span className="hot-list-el hot-list-icon">{follow.following ? <UnfollowIcon size={14} /> : <FollowIcon size={14} />}</span> }] : []),
    ...(onManageFollowers ? [{ ...MANAGE, trailing: followerCount > 0 ? <span className="text-body-sm-regular" style={{ marginLeft: 'auto', color: 'var(--slateTextSubtle)' }}>{followerCount}</span> : undefined }] : []),
  ]
  return (
    <>
      <span ref={ref} style={{ display: 'inline-flex' }}>
      <Button iconOnly variant={open ? 'secondary-filled' : 'ghost'} size="xs" aria-label="More" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Icon name="vmore" size={16} />
      </Button>
      </span>
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={ref} placement="bottom-end">
        <Dropdown className="fc-menu" variant="icon" options={email ? [...followers, ...OPTIONS, NEW_TAB] : [...OPTIONS, ...followers]} onChange={(v) => { setOpen(false); if (v === 'follow') follow?.onToggle(); if (v === 'manage-followers') onManageFollowers?.() }} />
      </Popover>
    </>
  )
}
