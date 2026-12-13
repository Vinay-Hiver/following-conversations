import { useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { Activity } from 'lucide-react'
import { Dropdown } from '../../components/Dropdown'
import type { DropdownOption } from '../../components/Dropdown'
import { Popover } from '../../components/Popover'
import { Icon } from '../../icons/Icon'

// The rows of the ⋮ menu, as in the activity-notes prototype: Chat, WhatsApp, SMS and Slack have only these two.
// In this prototype picking one only closes the menu. "Hide activity" has no HOT icon, so it uses lucide's (prototype only).
const OPTIONS: DropdownOption[] = [
  { value: 'hide-notes', label: 'Hide notes', icon: 'note' },
  { value: 'hide-activity', label: 'Hide activity', leading: <span className="hot-list-el hot-list-icon"><Activity size={14} /></span> },
]

/** The ⋮ menu at the top right of a Chat, WhatsApp, SMS or Slack conversation. */
export function ConversationMenu() {
  const ref = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <>
      <span ref={ref} style={{ display: 'inline-flex' }}>
      <Button iconOnly variant={open ? 'secondary-filled' : 'ghost'} size="xs" aria-label="More" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Icon name="vmore" size={16} />
      </Button>
      </span>
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={ref} placement="bottom-end">
        <Dropdown variant="icon" options={OPTIONS} onChange={() => setOpen(false)} />
      </Popover>
    </>
  )
}
