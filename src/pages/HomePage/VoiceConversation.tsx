import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Volume2 } from 'lucide-react'
import { Avatar } from '../../components/Avatar'
import type { AvatarColor } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { Icon } from '../../icons/Icon'
import { ActivityGroup } from './ActivityRow'
import type { ThreadActivity } from './ActivityRow'
import { ConversationMenu } from './ConversationMenu'
import type { FollowAction } from './ConversationMenu'
import type { HomeVoiceCall } from './homeData'

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/**
 * The Voice conversation, as in the design: a top bar, then one card with the caller, the recording player,
 * an AI summary and a collapsible transcript, and the activity under it. Play, pause and volume have no HOT icon,
 * so they use lucide's (prototype only). The recording is simulated: the bar just counts up.
 */
export function VoiceConversation({ name, voice, avatarColor, assignedBy, activity, follow, followerCount, onManageFollowers }: {
  name: string
  voice: HomeVoiceCall
  avatarColor?: AvatarColor
  /** Who assigned the call to you, for the line under the card. Leave out for none. */
  assignedBy?: string
  /** Follow, Unfollow and status events for this conversation. */
  activity?: ThreadActivity[]
  /** The Follow control, shown before the ⋮ menu. */
  follow?: FollowAction
  /** How many people follow it, shown in the ⋮ menu. */
  followerCount?: number
  /** Opens the follower roster from the ⋮ menu. */
  onManageFollowers?: () => void
}) {
  const [playing, setPlaying] = useState(false)
  const [pos, setPos] = useState(0)
  const [muted, setMuted] = useState(false)
  const [open, setOpen] = useState(false)
  const track = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!playing) return
    const t = window.setInterval(() => setPos((p) => (p + 1 >= voice.duration ? (setPlaying(false), voice.duration) : p + 1)), 1000)
    return () => window.clearInterval(t)
  }, [playing, voice.duration])

  const seek = (clientX: number) => {
    const r = track.current?.getBoundingClientRect()
    if (!r) return
    setPos(Math.round(Math.min(Math.max((clientX - r.left) / r.width, 0), 1) * voice.duration))
  }
  const pct = (pos / voice.duration) * 100
  const section = { display: 'flex', alignItems: 'center', gap: 'var(--spacing2)', color: 'var(--slateTextTitle)' } as const

  return (
    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', background: 'var(--slateSurfaceSubtle)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 49, boxSizing: 'border-box', padding: '0 var(--spacing4)', background: 'var(--slateSurfaceWhite)', borderBottom: '1px solid var(--slateBorderLight)' }}>
        <h2 className="text-body-md-semibold" style={{ margin: 0, color: 'var(--slateTextTitle)' }}>Voice call with {name}</h2>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--spacing2)' }}><ConversationMenu follow={follow} followerCount={followerCount} onManageFollowers={onManageFollowers} /></span>
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: 'var(--spacing3)' }}>
        <div style={{ background: 'var(--slateSurfaceWhite)', border: '1px solid var(--slateBorderLight)', borderRadius: 'var(--radius8)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing3)', padding: 'var(--spacing4)' }}>
            <Avatar initial={name.replace(/[^A-Za-z]/g, '').charAt(0).toUpperCase() || '#'} size="large" color={avatarColor} title={name} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="text-body-md-semibold" style={{ color: 'var(--slateTextTitle)' }}>{name}</div>
              <div style={{ font: 'var(--text-body-sm-regular)', color: 'var(--slateTextSubtle)' }}>{voice.phone}</div>
            </div>
            <span style={{ font: 'var(--text-body-sm-regular)', color: 'var(--slateTextSubtle)' }}>{voice.time}</span>
          </div>

          <div style={{ margin: '0 var(--spacing4) var(--spacing4)', display: 'flex', alignItems: 'center', gap: 'var(--spacing3)', padding: 'var(--spacing3)', border: '1px solid var(--primaryBorderLight, var(--primaryBorderDefault))', borderRadius: 'var(--radius8)', background: 'var(--primarySurfaceSubtle)' }}>
            <Button iconOnly variant="secondary" size="sm" aria-label={playing ? 'Pause' : 'Play'} onClick={() => { if (pos >= voice.duration) setPos(0); setPlaying((p) => !p) }}>
              {playing ? <Pause size={16} /> : <Play size={16} />}
            </Button>
            <div
              ref={track}
              role="slider"
              tabIndex={0}
              aria-label="Seek"
              aria-valuemin={0}
              aria-valuemax={voice.duration}
              aria-valuenow={pos}
              onClick={(e) => seek(e.clientX)}
              onKeyDown={(e) => { if (e.key === 'ArrowRight') setPos((p) => Math.min(p + 5, voice.duration)); if (e.key === 'ArrowLeft') setPos((p) => Math.max(p - 5, 0)) }}
              style={{ position: 'relative', flex: 1, height: 16, display: 'flex', alignItems: 'center', cursor: 'pointer' }}
            >
              <div style={{ width: '100%', height: 4, borderRadius: 'var(--radiusFull)', background: 'var(--slateBorderLight)' }} />
              <div style={{ position: 'absolute', left: 0, width: `${pct}%`, height: 4, borderRadius: 'var(--radiusFull)', background: 'var(--primarySurfaceDefault)' }} />
              <div style={{ position: 'absolute', left: `calc(${pct}% - 6px)`, width: 12, height: 12, borderRadius: '50%', background: 'var(--primarySurfaceDefault)' }} />
            </div>
            <span className="text-body-md-regular" style={{ color: 'var(--slateTextTitle)', whiteSpace: 'nowrap' }}>{clock(pos)} / {clock(voice.duration)}</span>
            <Button iconOnly variant={muted ? 'secondary-filled' : 'secondary'} size="sm" aria-label={muted ? 'Unmute' : 'Mute'} aria-pressed={muted} onClick={() => setMuted((m) => !m)}><Volume2 size={16} /></Button>
            <Button iconOnly variant="primary" size="sm" aria-label={`Call ${name}`}><Icon name="phone" size={16} /></Button>
          </div>

          <div style={{ padding: '0 var(--spacing4) var(--spacing4)' }}>
            <div className="text-body-md-semibold" style={section}><Icon name="magic" size={16} />Summary</div>
            <p className="text-body-md-regular" style={{ margin: 'var(--spacing3) 0 0', color: 'var(--slateTextBody)' }}>{voice.summary}</p>
          </div>

          <div style={{ borderTop: '1px solid var(--slateBorderLight)' }}>
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              style={{ all: 'unset', boxSizing: 'border-box', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--spacing4)', cursor: 'pointer' }}
            >
              <span className="text-body-md-semibold" style={section}><Icon name="transcript" size={16} />Transcript</span>
              <span style={{ display: 'inline-flex', transform: open ? 'rotate(180deg)' : undefined, transition: 'transform 120ms ease', color: 'var(--slateTextBody)' }}><Icon name="chevrondown" size={16} /></span>
            </button>
            {open && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing3)', padding: '0 var(--spacing4) var(--spacing4)' }}>
                {voice.transcript.map((l, i) => (
                  <div key={i} style={{ display: 'flex', gap: 'var(--spacing3)' }}>
                    <span style={{ flex: 'none', width: 40, font: 'var(--text-body-sm-regular)', color: 'var(--slateTextSubtle)' }}>{l.time}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="text-body-sm-semibold" style={{ color: 'var(--slateTextTitle)' }}>{l.from === 'agent' ? 'Agent' : name}</div>
                      <div className="text-body-md-regular" style={{ color: 'var(--slateTextBody)' }}>{l.text}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {assignedBy && (
          <div className="fc-activity">
            <div className="fc-activity__row"><Icon name="assigned" size={14} /><p>{assignedBy} assigned this conversation to you</p></div>
          </div>
        )}
        {activity && activity.length > 0 && <ActivityGroup rows={activity} />}
      </div>
    </div>
  )
}
