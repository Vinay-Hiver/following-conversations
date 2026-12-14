import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { AvatarColor } from '../../components/Avatar'
import type { ConversationChannel } from '../../components/ConversationCard'
import type { IconName } from '../../icons/iconData'
import { ChatConversation } from '../../patterns/ChatConversation'
import type { ChatThreadItem } from '../../patterns/ChatConversation'
import { nowLabel, scheduleUserReply } from '../../patterns/ChatConversation/simulatedReply'
import { ConversationList } from '../../patterns/ConversationList'
import { withLatest } from '../../patterns/ConversationList/latest'
import type { LatestMessage } from '../../patterns/ConversationList/latest'
import type { ConversationListItem } from '../../patterns/ConversationList/sampleData'
import { ConversationsSidebar } from '../../patterns/ConversationsSidebar'
import type { ConversationsSidebarSection } from '../../patterns/ConversationsSidebar'
import { channelViews, viewLibrary } from '../../patterns/ConversationsSidebar/data'
import { sampleSections } from '../../patterns/ConversationsSidebar/sampleData'
import { SummaryCard } from './SummaryCard'
import { EmailConversation } from '../../patterns/EmailConversation'
import type { EmailThreadMessage } from '../../patterns/EmailConversation'
import { agentEmail, scheduleEmailReply } from '../../patterns/EmailConversation/emailThread'
import { MainNav } from '../../patterns/MainNav'
import { navSampleFooterItems, navSampleItems, navSampleUserMenu } from '../../patterns/MainNav/sampleData'
import { PageLayout } from '../../patterns/PageLayout'
import { EmptyState } from '../../patterns/EmptyState'
import { Eye } from 'lucide-react' // Prototype only: HOT has no eye empty-state icon.
import { Button } from '../../components/Button'
import { Modal, ModalText } from '../../components/Modal'
import { Textarea } from '../../components/Textarea'
import { Tabs } from '../../components/Tabs'
import { Tooltip } from '../../components/Tooltip'
import { Icon } from '../../icons/Icon'
import { SlackConversation } from '../../patterns/SlackConversation'
import type { SlackThreadItem } from '../../patterns/SlackConversation'
import { addReaction, agentMessage, deleteMessage, removeReaction, scheduleSlackReply } from '../../patterns/SlackConversation/slackThread'
import { HomeRightPanel } from './HomeRightPanel'
import { NotificationsPanel } from './NotificationsPanel'
import { BellDot } from './BellDot'
import { FilterIcon, FollowIcon, SettingsIcon, SortIcon, UnfollowIcon } from './FollowIcons'
import { ActivityGroup } from './ActivityRow'
import { ConversationMenu } from './ConversationMenu'
import { VoiceConversation } from './VoiceConversation'
import { FollowersButton, FollowersField, PriorityStyleSwitch, RosterPlacementSwitch } from './FollowersRoster'
import type { PriorityStyle } from './FollowersRoster'
import type { RosterPlacement, Teammate } from './FollowersRoster'
import type { ThreadActivity } from './ActivityRow'
import type { HomePerson } from './HomeRightPanel'
import type { FollowerAlert } from './NotificationsPanel'
import { homeData, PRIORITY_SAMPLE_IDS } from './homeData'
import type { HomeConversation, HomeData, HomeInbox, HomeStatus } from './homeData'

const avatarColors: AvatarColor[] = ['violet', 'lightBlue', 'green', 'orange', 'purple', 'red', 'yellow', 'grey']
const channelIcons: Record<ConversationChannel, IconName> = { chat: 'chatinbox', slack: 'slack', whatsapp: 'whatsapp', sms: 'sms', email: 'mailbox', voice: 'voice' }
const hasNoList = (viewId: string) => /-(tags|allViews)$/.test(viewId)
/** The key of an inbox in the sidebar: its own id, or its channel when it has none. Lets one channel have several inboxes. */
const keyOf = (inbox: HomeInbox) => inbox.id ?? inbox.channel

type ChatChannel = 'chat' | 'whatsapp' | 'sms'
const isChat = (c: ConversationChannel): c is ChatChannel => c === 'chat' || c === 'whatsapp' || c === 'sms'

/** Turns the data of each conversation into the thread its conversation view shows. */
const chatThread = (c: HomeConversation, channel: ConversationChannel): ChatThreadItem[] =>
  c.messages.map((m, i) => ({ id: String(i + 1), kind: 'message', from: m.from === 'customer' ? 'user' : 'agent', text: m.text, time: m.time, agentName: m.from === 'agent' ? 'Perry' : undefined, status: channel === 'whatsapp' && m.from === 'agent' ? m.status ?? 'sent' : undefined }))
const slackThread = (c: HomeConversation): SlackThreadItem[] => c.messages.map((m, i) => ({ id: String(i + 1), from: m.from === 'customer' ? 'user' : 'agent', text: m.text, time: m.time, reactions: m.reactions }))
const customerAddress = (c: HomeConversation) => c.email ?? `${c.name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`
/** The team's addresses. Andy (id 'alex') is the signed-in user; Adam and Amy are teammates. */
const agentAddress = { alex: 'alex@acme.com', adam: 'adam@acme.com', amy: 'amy@acme.com' } as const
const agentAddresses: string[] = Object.values(agentAddress)
/** Who answered a conversation: Alex on his own (Mine); otherwise Adam in the first inbox, Amy in the second. */
const agentFor = (c: HomeConversation, inboxIndex: number) => (c.assignee === 'alex' ? agentAddress.alex : inboxIndex % 2 ? agentAddress.amy : agentAddress.adam)
const emailThread = (c: HomeConversation, color: AvatarColor, inboxIndex = 0): EmailThreadMessage[] => c.messages.map((m, i) => ({ id: String(i + 1), email: m.from === 'customer' ? customerAddress(c) : agentFor(c, inboxIndex), avatarColor: m.from === 'customer' ? color : 'lightBlue', time: m.time, body: m.text }))

const FOLLOWING = 'following'
const MY_WORK = 'my-work'
/**
 * Follow lives in the right panel's Followers field on every channel (tick yourself to follow). The eye in the conversation
 * toolbar, and the toolbar roster placement, are switched off but kept: set this to true to bring the eye back.
 */
const SHOW_TOOLBAR_FOLLOW = false

/** Teammates who can follow a conversation, and the shared inboxes each can access (by inbox key). Dwight has no Email access, Jim no chat channels. */
const TEAMMATES: Teammate[] = [
  { id: 'alex', name: 'Andy', color: 'violet', inboxes: ['chat', 'slack', 'whatsapp', 'sms', 'email01', 'voice'] },
  { id: 'adam', name: 'Adam', color: 'orange', inboxes: ['chat', 'slack', 'whatsapp', 'sms', 'email01', 'voice'] },
  { id: 'amy', name: 'Amy', color: 'green', inboxes: ['chat', 'slack', 'whatsapp', 'sms', 'email01', 'voice'] },
  { id: 'jim', name: 'Jim Halpert', color: 'lightBlue', inboxes: ['slack', 'email01', 'voice'] },
  { id: 'pam', name: 'Pam Beesly', color: 'red', inboxes: ['chat', 'whatsapp', 'sms', 'email01'] },
  { id: 'dwight', name: 'Dwight Schrute', color: 'yellow', inboxes: ['chat', 'slack', 'whatsapp', 'sms', 'voice'] },
]
/** Teammates who already follow some conversations when the prototype starts. */
const SEED_FOLLOWERS: Record<string, string[]> = { 'email-15': ['adam'], 'email-16': ['amy', 'jim'], 'chat-mine-0': ['pam'] }

/** The signed-in user, and the people in the Assignee and Co-assignee lists. */
const ME = 'alex'
/** Why each sample email was prioritised (dummy text for the line under Generate summary). */
const PRIORITY_REASONS: Record<string, string> = {
  'email-pri-0': 'the customer asks to speak to a manager',
  'email-pri-1': 'the customer is threatening to cancel',
  'email-pri-2': 'the customer wants the billing dispute escalated to a manager',
  'chat-pri-0': 'the customer asks to speak to a manager',
  'whatsapp-pri-0': 'the customer asks for a manager to call them about a refund',
}
const NONE = 'none'
const people: HomePerson[] = [{ value: ME, label: 'Andy (you)', color: 'violet' }, { value: 'adam', label: 'Adam', color: 'orange' }, { value: 'amy', label: 'Amy', color: 'green' }]

/** Prototype only: follows, statuses, unseen marks, alerts and activity are kept in the browser, so they survive a reload. */
const STORE = 'following-conversations-v2'
type Saved = Partial<{ followers: Record<string, string[]>; placement: RosterPlacement; followed: string[]; hasFollowed: boolean; statuses: Record<string, HomeStatus>; unseen: string[]; alerts: FollowerAlert[]; activity: Record<string, ThreadActivity[]> }>
// The prototype always starts fresh (nobody follows anything, no follow activity), so an old session is never read back.
const loadSaved = (): Saved => { try { window.localStorage.removeItem(STORE) } catch { /* storage unavailable */ } return {} }
const statusIcon: Record<HomeStatus, IconName> = { open: 'openstatus', pending: 'pendingstatus', closed: 'closedstatus' }
const statusLabel: Record<HomeStatus, string> = { open: 'Open', pending: 'Pending', closed: 'Closed' }

/** The card of a conversation in the list. */
const toListItem = (c: HomeConversation): ConversationListItem => ({ id: c.id, name: c.name, date: c.date, unread: c.unread, sla: c.sla, tags: c.tags, moreCount: c.moreCount, callDirection: c.call })

/** The Shared Inbox part of the sidebar, built from the inboxes: each inbox gets its channel's views, counted by its conversations. */
function sharedInboxItems(inboxes: HomeInbox[], countOf: (inbox: HomeInbox, viewLabel: string) => number) {
  return inboxes.map((inbox) => ({
    id: keyOf(inbox),
    label: inbox.label,
    icon: channelIcons[inbox.channel],
    views: channelViews[inbox.channel].map((key) => {
      const v = viewLibrary[key]
      return { id: `${keyOf(inbox)}-${v.id}`, label: v.label, icon: v.icon, count: v.hasCount ? countOf(inbox, v.label) : undefined }
    }),
  }))
}

/**
 * The Home page of Hiver: Main nav, Conversations sidebar, the Conversation list of the chosen view, the conversation next to it, and the Right panel.
 * Everything it shows comes from `data` (see homeData.ts): the inboxes (channels) in the sidebar, their conversations and messages, and the custom fields.
 * Chat, WhatsApp, SMS, Slack and Email conversations can be read and answered (the customer replies a moment later). Voice shows the call: recording, summary and transcript.
 * Tags and All Views show no list.
 */
export function HomePage({ data = homeData, onNavChange }: { data?: HomeData; /** Called with the id of the Main nav item that was pressed (for example `admin`), so a page above can switch to it. */ onNavChange?: (id: string) => void }) {
  const { customFields } = data
  // Copies of an email removed from an inbox (Remove from shared inbox). The other inbox keeps its copy.
  const [removed, setRemoved] = useState<string[]>([])
  const inboxes = useMemo(() => data.inboxes.map((i) => ({ ...i, conversations: i.conversations.filter((c) => !removed.includes(c.id)) })), [data.inboxes, removed])
  const first = inboxes[0]
  const [saved] = useState(loadSaved)
  const [navValue, setNavValue] = useState('conversations')
  // My Work is the default view.
  const firstMine = inboxes.flatMap((i) => i.conversations).find((c) => c.id === 'email-15')
  // The first My Work view (Live Queue) is the active row when the prototype starts.
  const [view, setView] = useState(() => sampleSections(true, []).flatMap((sec) => sec.items).find((it) => it.id === MY_WORK)?.views?.[0]?.id ?? MY_WORK)
  // The icon at the top of the Conversation list hides the Conversations sidebar. The Main nav stays.
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [selected, setSelected] = useState<string | undefined>(firstMine?.id)
  const [threads, setThreads] = useState<Record<string, ChatThreadItem[]>>(() => Object.fromEntries(inboxes.filter((i) => isChat(i.channel)).flatMap((i) => i.conversations.map((c) => [c.id, chatThread(c, i.channel)]))))
  const [slackThreads, setSlackThreads] = useState<Record<string, SlackThreadItem[]>>(() => Object.fromEntries(inboxes.filter((i) => i.channel === 'slack').flatMap((i) => i.conversations.map((c) => [c.id, slackThread(c)]))))
  // Statuses, so the Status field and the Following list agree.
  const [statuses, setStatuses] = useState<Record<string, HomeStatus>>(() => ({ ...Object.fromEntries(inboxes.flatMap((i) => i.conversations.map((c) => [c.id, c.status ?? 'open']))), ...saved.statuses }))
  // Conversations the signed-in user follows, newest follow first. The Following tab shows after the first follow and stays.
  const [followed, setFollowed] = useState<string[]>(saved.followed ?? [])
  // Teammates following each conversation besides you (your own follow is `followed`), and where the roster shows.
  const [teamFollowers, setTeamFollowers] = useState<Record<string, string[]>>(saved.followers ?? SEED_FOLLOWERS)
  const [placement, setPlacement] = useState<RosterPlacement>(saved.placement ?? 'toolbar')
  const [hasFollowed, setHasFollowed] = useState(saved.hasFollowed ?? false)
  // Followed conversations with activity the follower hasn't seen yet. Each counts once, however many messages arrived. Opening it clears it.
  const [unseen, setUnseen] = useState<string[]>(saved.unseen ?? [])
  // Internal activity on each inbox copy (Follow, Unfollow, status changes), oldest first. It shows inside the thread, after the message it followed.
  // Your own instruction for what needs attention in Following. Saved only for this session; matching is not built yet.
  const [priority, setPriority] = useState('')
  const [priorityStyle, setPriorityStyle] = useState<PriorityStyle>('info')
  const [priorityDraft, setPriorityDraft] = useState<string | null>(null)
  const [activity, setActivity] = useState<Record<string, ThreadActivity[]>>(saved.activity ?? {})
  const messageCount = (id: string) => emailThreads[id]?.length ?? slackThreads[id]?.length ?? threads[id]?.filter((m) => m.kind === 'message').length ?? 0
  const log = (id: string, kind: ThreadActivity['kind'], icon: IconName, text: string) => setActivity((p) => ({ ...p, [id]: [...(p[id] ?? []), { id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind, icon, text, time: nowLabel(), after: messageCount(id) }] }))
  // The activity after each message, by message id, as one group per message (a row logged before any message sits after the first).
  const rowsAfter = (id: string, messageIds: string[]) => {
    const groups: Record<string, ThreadActivity[]> = {}
    for (const ev of activity[id] ?? []) {
      const mid = messageIds[Math.min(Math.max(ev.after, 1), messageIds.length) - 1]
      if (mid) (groups[mid] ??= []).push(ev)
    }
    const out: Record<string, ReactNode> = {}
    for (const [mid, rows] of Object.entries(groups)) out[mid] = <ActivityGroup rows={rows} />
    return out
  }
  const setFollow = (id: string, on: boolean) => {
    setFollowed((prev) => (on ? (prev.includes(id) ? prev : [id, ...prev]) : prev.filter((x) => x !== id)))
    if (on) setHasFollowed(true)
  }
  // Who owns each conversation. Assignment and following never start or stop each other.
  const [assignees, setAssignees] = useState<Record<string, string>>({})
  const [coAssignees, setCoAssignees] = useState<Record<string, string>>({})
  const startAssignee = useMemo(() => Object.fromEntries(inboxes.flatMap((i) => i.conversations.map((c) => [c.id, c.assignee ?? 'adam']))), [inboxes])
  const assigneeOf = (id: string) => assignees[id] ?? startAssignee[id] ?? 'adam'
  // The conversations a view lists: Mine is yours, Unassigned has no owner. Every other view is empty in this prototype.
  // A closed conversation leaves every other view and lives in Closed (every channel).
  const inView = (inbox: HomeInbox, viewLabel?: string) => inbox.conversations.filter((c) => {
    const closed = (statuses[c.id] ?? 'open') === 'closed'
    if (viewLabel === 'Closed') return closed
    if (closed) return false
    return viewLabel === 'Mine' ? assigneeOf(c.id) === ME : viewLabel === 'Unassigned' ? assigneeOf(c.id) === NONE : false
  })
  const coAssigneeOf = (id: string) => coAssignees[id] ?? NONE
  // Inboxes the signed-in user has lost access to. Following never grants access.
  const [revoked, setRevoked] = useState<string[]>([])
  const accessible = inboxes.filter((i) => !revoked.includes(keyOf(i)))
  // Follow and Unfollow are saved for a moment; when one fails, the old state stays and Retry is offered.
  const [failNext, setFailNext] = useState(false)
  const [followBusy, setFollowBusy] = useState<string | null>(null)
  const [followError, setFollowError] = useState<{ id: string; on: boolean } | null>(null)
  const requestFollow = (id: string, on: boolean) => {
    setFollowError(null)
    setFollowBusy(id)
    const fails = failNext
    // Unfollowing from the Following tab removes it from view and moves to the next followed conversation.
    const fromFollowing = !on && view === FOLLOWING
    const list = followedEntries.map((e) => e.conv.id)
    const at = list.indexOf(id)
    const next = list[at + 1] ?? list[at - 1]
    window.setTimeout(() => {
      setFollowBusy(null)
      if (fails) { setFailNext(false); setFollowError({ id, on }); return }
      // Only a real change is logged; a repeat that changes nothing adds no entry.
      if (live.current.followed.includes(id) !== on) log(id, 'follow', 'view2', on ? 'You followed this conversation' : 'You unfollowed this conversation')
      if (!on) setUnseen((p) => p.filter((x) => x !== id))
      setFollow(id, on)
      if (fromFollowing) setSelected(next)
    }, 600)
  }
  // No confirmation: Follow and Unfollow happen straight away.
  const toggleFollow = requestFollow
  // The roster checkbox applies at once (no simulated save), so it never lags behind the click.
  const followNow = (id: string, on: boolean) => {
    const fromFollowing = !on && view === FOLLOWING
    const list = followedEntries.map((e) => e.conv.id)
    const at = list.indexOf(id)
    const next = list[at + 1] ?? list[at - 1]
    if (live.current.followed.includes(id) !== on) log(id, 'follow', 'view2', on ? 'You followed this conversation' : 'You unfollowed this conversation')
    if (!on) setUnseen((p) => p.filter((x) => x !== id))
    setFollow(id, on)
    if (fromFollowing) setSelected(next)
  }
  const [emailThreads, setEmailThreads] = useState<Record<string, EmailThreadMessage[]>>(() => Object.fromEntries(inboxes.filter((i) => i.channel === 'email').flatMap((i, k) => i.conversations.map((c, n) => [c.id, emailThread(c, avatarColors[n % avatarColors.length], k)]))))

  // Follower alerts in the bell. Only entering or leaving Closed alerts a follower; Open <-> Pending does not.
  const [alerts, setAlerts] = useState<FollowerAlert[]>(saved.alerts ?? [])
  const [bellOpen, setBellOpen] = useState(false)
  const closeBell = useCallback(() => setBellOpen(false), [])
  // The latest statuses and follows, for changes that land later (a customer's reply arrives a moment after sending).
  const live = useRef({ statuses, followed, revoked, selected })
  live.current = { statuses, followed, revoked, selected }
  // Marks a followed conversation unseen, unless it is the one open on screen.
  const markUnseen = (id: string) => { if (live.current.followed.includes(id) && live.current.selected !== id) setUnseen((p) => (p.includes(id) ? p : [...p, id])) }
  // Opening a conversation clears its unseen mark.
  useEffect(() => { if (selected) setUnseen((p) => (p.includes(selected) ? p.filter((x) => x !== selected) : p)) }, [selected])
  useEffect(() => {
    try { window.localStorage.setItem(STORE, JSON.stringify({ followers: teamFollowers, placement, followed, hasFollowed, statuses, unseen, alerts, activity })) } catch { /* storage unavailable */ }
  }, [teamFollowers, placement, followed, hasFollowed, statuses, unseen, alerts, activity])
  const findConv = (id: string) => inboxes.flatMap((i) => i.conversations.map((c) => ({ inbox: i, conv: c }))).find((e) => e.conv.id === id)
  /** Changes a status. `by` is who changed it; leave it out for the signed-in user, whose own changes never alert them. */
  const changeStatus = (id: string, next: HomeStatus, by?: string) => {
    const prev = live.current.statuses[id] ?? 'open'
    if (prev === next) return
    live.current = { ...live.current, statuses: { ...live.current.statuses, [id]: next } }
    setStatuses((p) => ({ ...p, [id]: next }))
    log(id, 'status', statusIcon[next], `${by ? (by === 'a customer reply' ? 'A customer reply' : by) : 'You'} ${prev === 'closed' ? 'reopened this conversation' : `changed the status to ${statusLabel[next]}`}`)
    // A followed conversation that reopens, by anyone (a teammate, a customer reply or you), comes back to the top of Following, unseen, even with no new message.
    if (prev === 'closed' && live.current.followed.includes(id)) {
      live.current = { ...live.current, followed: [id, ...live.current.followed.filter((x) => x !== id)] }
      setFollowed((p) => [id, ...p.filter((x) => x !== id)])
      setUnseen((p) => (p.includes(id) ? p : [...p, id]))
    }
    // Bell alerts are for other people's changes only; your own never alert you.
    if (!by || !live.current.followed.includes(id)) return
    const kind = next === 'closed' ? 'closed' : prev === 'closed' ? 'reopened' : null
    const entry = findConv(id)
    // No follower updates once access to the inbox is gone.
    if (entry && live.current.revoked.includes(keyOf(entry.inbox))) return
    if (kind && entry) setAlerts((a) => [{ id: `${id}-${Date.now()}`, convId: id, kind, subject: entry.conv.subject ?? 'No subject', inbox: entry.inbox.label, by, time: nowLabel(), read: false }, ...a])
  }
  // A customer reply reopens a closed conversation: one reopen alert, no separate reply alert. A reply to an open one alerts no one.
  const customerReplied = (id: string) => { if ((live.current.statuses[id] ?? 'open') === 'closed') changeStatus(id, 'open', 'a customer reply') }
  // A new customer message: unseen for a follower (once), and it reopens a closed conversation.
  const customerMessage = (id: string) => { markUnseen(id); customerReplied(id) }
  const openAlert = (a: FollowerAlert) => {
    setAlerts((prev) => prev.map((x) => (x.id === a.id ? { ...x, read: true } : x)))
    setBellOpen(false)
    setNavValue('conversations')
    const entry = findConv(a.convId)
    if (!entry) return
    setView(followed.includes(a.convId) ? FOLLOWING : `${keyOf(entry.inbox)}-${channelViews[entry.inbox.channel][0]}`)
    setSelected(a.convId)
  }

  // The inbox the sidebar opens expanded. Jumping to another inbox's copy expands that inbox (the sidebar is rebuilt to pick it up).
  const [expandedInbox, setExpandedInbox] = useState('')
  const [sidebarKey, setSidebarKey] = useState(0)
  // My Work: conversations you are assigned or co-assigned, from the inboxes you can reach. Its views (Live Queue, Standard Queue) all list them.
  const myWorkAll = accessible.flatMap((i) => i.conversations.filter((c) => (statuses[c.id] ?? 'open') !== 'closed' && (assigneeOf(c.id) === ME || coAssigneeOf(c.id) === ME)).map((c) => ({ inbox: i, conv: c })))
  // Erin Hannon's email leads My Work.
  const myWorkEntries = [...myWorkAll.filter((e) => e.conv.id === 'email-15'), ...myWorkAll.filter((e) => e.conv.id !== 'email-15')]
  // Followed conversations you can reach, from every shared email inbox. Only Open and Pending show; a closed one stays followed but leaves the list.
  const followedEntries = followed.flatMap((id) => accessible.flatMap((i) => i.conversations.filter((c) => c.id === id && (statuses[c.id] ?? 'open') !== 'closed').map((c) => ({ inbox: i, conv: c }))))
  // A saved prioritization brings in a few sample emails that match it (dummy data), shown first in Following.
  const prioritized = priority ? accessible.flatMap((i) => i.conversations.filter((c) => PRIORITY_SAMPLE_IDS.includes(c.id) && followed.includes(c.id) && (statuses[c.id] ?? 'open') !== 'closed').map((c) => ({ inbox: i, conv: c }))) : []
  const followingEntries = [...prioritized, ...followedEntries.filter((e) => !PRIORITY_SAMPLE_IDS.includes(e.conv.id) || !priority)]
  const followingCount = followingEntries.filter((e) => unseen.includes(e.conv.id) || prioritized.includes(e)).length
  const sections = useMemo<ConversationsSidebarSection[]>(() => {
    const base = sampleSections(true, first ? [first.channel] : [])
    return base.map((sec, n) => {
      if (sec.title === 'Shared Inbox') return { ...sec, items: sharedInboxItems(accessible, (i, label) => inView(i, label).length).map((it) => ({ ...it, defaultExpanded: it.id === expandedInbox })) }
      // Following sits right after My Work in the personal section, once the user has followed something.
      if (n === 0) return { ...sec, items: sec.items.flatMap((it) => {
        // Personal is a plain row with nothing under it, so tapping it does nothing.
        if (it.label === 'Personal') return [{ ...it, views: undefined }]
        if (it.id !== MY_WORK) return [it]
        const myWork = { ...it, defaultExpanded: true, count: String(myWorkEntries.length), views: it.views?.map((v) => ({ ...v, count: myWorkEntries.length })) }
        // The count is followed conversations with unseen activity, not every follow.
        return hasFollowed ? [myWork, { id: FOLLOWING, label: 'Following', icon: 'view2' as const, count: followingCount ? String(followingCount) : undefined }] : [myWork]
      }) }
      return sec
    })
  }, [accessible, first, hasFollowed, expandedInbox, myWorkEntries.length, assignees, followingCount]) // eslint-disable-line react-hooks/exhaustive-deps


  const myWorkViews = [MY_WORK, ...(sections.flatMap((sec) => sec.items).find((it) => it.id === MY_WORK)?.views?.map((v) => v.id) ?? [])]
  const inboxOf = (key: string) => inboxes.find((i) => keyOf(i) === key)
  // Going to a view selects the first conversation in it (Tags and All Views show no list).
  // Prototype only: these sidebar entries are clickable but do nothing.
  const inert = ['Team', 'Tickets', 'Tags', 'All Views', 'Personal', 'Sent', 'Drafts', 'Spam', 'All mail']
  const go = (id: string) => {
    const entry = sections.flatMap((sec) => sec.items).flatMap((it) => [it, ...(it.views ?? [])]).find((x) => x.id === id)
    if (entry && inert.includes(entry.label)) return
    setView(id)
    // Opening Following lands on a conversation already seen, so the unseen ones keep their mark until you open them.
    if (id === FOLLOWING) { setSelected(followedEntries.find((e) => !unseen.includes(e.conv.id))?.conv.id); return }
    if (myWorkViews.includes(id)) { setSelected(myWorkEntries[0]?.conv.id); return }
    const itemId = sections.flatMap((sec) => sec.items).find((it) => it.views?.some((v) => v.id === id))?.id
    const inbox = itemId ? inboxOf(itemId) : undefined
    const label = sections.flatMap((sec) => sec.items).flatMap((it) => it.views ?? []).find((v) => v.id === id)?.label
    setSelected(inbox && !hasNoList(id) ? inView(inbox, label)[0]?.id : undefined)
  }
  // The second line of each card is the latest message of its thread, as it stands now (a message you send shows with the reply arrow).
  // Line breaks become spaces, so the preview reads past the greeting ("Hi, Our latest invoice…").
  const flat = (text: string) => text.replace(/\s+/g, ' ').trim()
  const latestFor = (id: string): LatestMessage | undefined => {
    const chat = threads[id]?.filter((m) => m.kind === 'message')
    const lastChat = chat?.[chat.length - 1]
    if (lastChat && lastChat.kind === 'message') return { text: flat(lastChat.text), sent: lastChat.from === 'agent' }
    const slack = slackThreads[id]
    if (slack?.length) return { text: flat(slack[slack.length - 1].text), sent: slack[slack.length - 1].from === 'agent' }
    const email = emailThreads[id]
    if (email?.length) return { text: flat(email[email.length - 1].body), sent: agentAddresses.includes(email[email.length - 1].email) }
    return undefined
  }

  // The inbox and view being shown, found from the sidebar's own data.
  const currentView = sections.flatMap((sec) => sec.items).flatMap((item) => (item.views ?? []).map((v) => ({ inbox: inboxOf(item.id), view: v }))).find((x) => x.view.id === view && x.inbox && !hasNoList(view))
  const isFollowing = view === FOLLOWING
  const isMyWork = myWorkViews.includes(view)
  const myWorkViewLabel = sections.flatMap((sec) => sec.items).flatMap((it) => it.views ?? []).find((v) => v.id === view)?.label
  const personalEntries = isFollowing ? followingEntries : myWorkEntries
  const isPersonal = isFollowing || isMyWork
  // The open conversation and its inbox. In Following or My Work it can come from any email inbox, and stays open after Unfollow.
  const openEntry = inboxes.flatMap((i) => i.conversations.map((c) => ({ inbox: i, conv: c }))).find((e) => e.conv.id === selected)
  const inbox = isPersonal ? openEntry?.inbox ?? personalEntries[0]?.inbox : currentView?.inbox
  // Access was revoked: the conversation is not shown, even from an old link.
  const noAccess = !!openEntry && revoked.includes(keyOf(openEntry.inbox))
  // Other inboxes you can reach that hold the same email.
  const otherInboxes = openEntry ? accessible.filter((i) => i.id !== openEntry.inbox.id && i.conversations.some((c) => c.email === openEntry.conv.email && c.subject === openEntry.conv.subject)).map((i) => i.label) : []
  const channel = inbox?.channel
  const selectedConv = inbox?.conversations.find((c) => c.id === selected)
  const selectedIndex = inbox && selected ? inbox.conversations.findIndex((c) => c.id === selected) : 0
  // Following and My Work cards look like the inbox cards: the latest message, no inbox, role or status chips.
  const listItems = isPersonal
    // In Following, the unread look is the follower's own unseen mark, not the shared inbox's read state.
    ? withLatest(personalEntries.map(({ conv: c, inbox: ib }) => ({ ...toListItem(c), channel: ib.channel })), latestFor).map((it) => (isFollowing ? { ...it, unread: unseen.includes(it.id) || (!!priority && PRIORITY_SAMPLE_IDS.includes(it.id)), tags: priority && PRIORITY_SAMPLE_IDS.includes(it.id) ? [priorityStyle === 'info' ? { label: 'Prioritized', color: 'red' as const, iconRight: 'info' as const, tooltip: `Prioritised because ${PRIORITY_REASONS[it.id]}` } : { label: 'Prioritized', color: 'red' as const, icon: 'ai' as const }] : it.tags } : it))
    : inbox ? withLatest(inView(inbox, currentView?.view.label).map(toListItem), latestFor) : []
  const color = avatarColors[Math.max(selectedIndex, 0) % avatarColors.length]

  // The follower roster of the open conversation: you first when you follow, then teammates in the order they were added.
  const rosterProps = selected && inbox ? {
    followers: [...(followed.includes(selected) ? [ME] : []), ...(teamFollowers[selected] ?? [])],
    me: ME,
    teammates: TEAMMATES,
    inboxKey: keyOf(inbox),
    onAdd: (id: string) => {
      if (id === ME) { followNow(selected, true); return }
      setTeamFollowers((p) => ({ ...p, [selected]: [...(p[selected] ?? []), id] }))
      log(selected, 'follow', 'team', `You added ${TEAMMATES.find((t) => t.id === id)?.name ?? id} as a follower`)
    },
    onRemove: (id: string) => {
      if (id === ME) { followNow(selected, false); return }
      setTeamFollowers((p) => ({ ...p, [selected]: (p[selected] ?? []).filter((x) => x !== id) }))
      log(selected, 'follow', 'team', `You removed ${TEAMMATES.find((t) => t.id === id)?.name ?? id} as a follower`)
    },
  } : null
  // The eye (Follow / Unfollow) in a conversation's top bar, with its error mark when a request fails.
  const followControls = (tip: 'top' | 'bottom') => selected ? (
                  <>
                    {/* The eye, with the follower count right beside it (toolbar placement): the eye follows or unfollows, the number opens the roster. */}
                    <span style={{ display: 'inline-flex', alignItems: 'center' }}>
                    <Tooltip content={followed.includes(selected) ? 'Unfollow' : 'Follow'} placement={tip} portal>
                      <Button iconOnly variant={followed.includes(selected) ? 'secondary-filled' : 'ghost'} size="xs" disabled={followBusy === selected} aria-label={followed.includes(selected) ? 'Unfollow' : 'Follow'} aria-pressed={followed.includes(selected)} onClick={() => toggleFollow(selected, !followed.includes(selected))}>
                        {followed.includes(selected) ? <UnfollowIcon /> : <FollowIcon />}
                      </Button>
                    </Tooltip>
                    {placement === 'toolbar' && rosterProps && <FollowersButton {...rosterProps} tooltipPlacement={tip} />}
                    </span>
                    {followError?.id === selected && (
                      // No separate Retry: the eye button stays enabled and is the retry.
                      <Tooltip content={`Couldn't ${followError.on ? 'follow' : 'unfollow'} conversation. Try again`} placement={tip} portal>
                        <span role="alert" aria-label={`Couldn't ${followError.on ? 'follow' : 'unfollow'} conversation. Try again`} style={{ display: 'inline-flex', color: 'var(--errorTextBody)' }}><Icon name="alerttriangle" size={16} /></span>
                      </Tooltip>
                    )}
                  </>
  ) : null

  return (
    <div style={{ height: '100vh' }}>
      <PageLayout
        variant="home"
        sidebarCollapsed={sidebarCollapsed}
        nav={<MainNav items={navSampleItems} footerItems={navSampleFooterItems} value={navValue} onChange={(id) => {
          // The bell opens the follower alerts beside it; the page stays.
          if (id === 'notifications') { const open = !bellOpen; setBellOpen(open); setNavValue(open ? 'notifications' : 'conversations'); return }
          setBellOpen(false); setNavValue(id); onNavChange?.(id)
        }} user={{ initial: 'A', name: 'Andy' }} userMenu={navSampleUserMenu} />}
        sidebar={<ConversationsSidebar key={sidebarKey} sections={sections} value={view}
          onChange={go}
          // Opening an inbox lands on its first view.
          onExpandedChange={(id, open) => { const firstView = sections.flatMap((sec) => sec.items).find((i) => i.id === id)?.views?.[0]; if (open && firstView) go(firstView.id) }}
        />}
        rightPanel={noAccess || !selectedConv ? undefined : <HomeRightPanel
          inboxName={inbox?.label ?? ''}
          coAssignee={channel === 'email'}
          customFields={customFields}
          contact={selectedConv ? { name: selectedConv.name, email: channel === 'email' ? customerAddress(selectedConv) : selectedConv.email } : undefined}
          status={(selected && statuses[selected]) || 'open'}
          onStatusChange={(s) => {
            if (!selected) return
            // Closing (or reopening from Closed) takes the conversation out of this list: open the next one.
            const leaves = isMyWork || isFollowing || currentView ? (s === 'closed') !== (currentView?.view.label === 'Closed') && (statuses[selected] ?? 'open') !== s : false
            const ids = listItems.map((i) => i.id)
            const at = ids.indexOf(selected)
            const next = ids[at + 1] ?? ids[at - 1]
            changeStatus(selected, s)
            if (leaves) setSelected(next)
          }}
          people={people}
          followers={(!SHOW_TOOLBAR_FOLLOW || placement === 'panel') && rosterProps ? <FollowersField {...rosterProps} /> : undefined}
          assignee={selected ? assigneeOf(selected) : 'adam'}
          onAssigneeChange={(v) => selected && setAssignees((p) => ({ ...p, [selected]: v }))}
          coAssigneeValue={selected ? coAssigneeOf(selected) : NONE}
          onCoAssigneeChange={(v) => selected && setCoAssignees((p) => ({ ...p, [selected]: v }))}
          otherInboxes={channel === 'email' ? otherInboxes : undefined}
          onOpenInbox={(label) => {
            // Go to that inbox, on the view that lists this email's copy (Mine or Unassigned), with the copy open.
            const to = accessible.find((i) => i.label === label)
            const copy = to?.conversations.find((c) => c.email === openEntry?.conv.email && c.subject === openEntry?.conv.subject)
            if (!to || !copy) return
            const views = sections.flatMap((sec) => sec.items).find((it) => it.id === keyOf(to))?.views ?? []
            const v = views.find((x) => !hasNoList(x.id) && inView(to, x.label).some((c) => c.id === copy.id)) ?? views[0]
            if (!v) return
            setExpandedInbox(keyOf(to))
            setSidebarKey((k) => k + 1)
            setView(v.id)
            setSelected(copy.id)
          }}
          onRemoveFromInbox={() => {
            if (!selected) return
            setRemoved((p) => [...p, selected])
            setFollowed((p) => p.filter((x) => x !== selected))
            setSelected(listItems.find((c) => c.id !== selected)?.id)
          }}
        />}
      >
        {isPersonal && personalEntries.length === 0 && !noAccess && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
            {isFollowing
              ? (
                // Like EmptyState, with an eye: HOT has no eye empty-state icon, so this one is from lucide (prototype only).
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 'var(--spacing2)', maxWidth: 520, padding: '0 var(--spacing4)' }}>
                  <span aria-hidden="true" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 56, height: 56, marginBottom: 'var(--spacing4)', borderRadius: '50%', background: 'var(--slateSurfaceDisabled)', color: 'var(--slateTextBody)' }}><Eye size={24} strokeWidth={2} /></span>
                  <h2 className="text-body-lg-semibold" style={{ margin: 0, color: 'var(--slateTextTitle)' }}>No followed conversations</h2>
                  <p className="text-body-md-regular" style={{ margin: 0, color: 'var(--slateTextSubtle)' }}>Conversations you follow show here while they're open or pending. To follow one, add yourself under Followers in its right panel.</p>
                </div>
              )
              : <EmptyState icon="email" title="Nothing in My Work" description="Conversations assigned or co-assigned to you show here." />}
          </div>
        )}
        {(isPersonal ? personalEntries.length > 0 || noAccess : currentView) && inbox && channel && (
          <div style={{ display: 'flex', height: '100%' }}>
            <div style={{ position: 'relative', display: 'flex', flex: 'none' }}>
            <ConversationList
              title={isFollowing ? 'Following' : isMyWork ? myWorkViewLabel ?? 'My Work' : currentView?.view.label ?? ''}
              icon={isFollowing ? 'view2' : undefined}
              subtitle={isFollowing ? '' : isMyWork ? 'My Work' : undefined}
              channel={channel}
              conversations={listItems}
              selectedId={selected}
              onSelect={setSelected}
              onIconClick={() => setSidebarCollapsed((c) => !c)}
              iconLabel={sidebarCollapsed ? 'Show the sidebar' : 'Hide the sidebar'}
            />
            {/* Sort and Filter, top right of the Following list as in Unassigned. HOT's list header has no slot for them, so they sit over it (prototype only). */}
            {isFollowing && (
              <div style={{ position: 'absolute', top: 0, height: 44, right: 12, display: 'flex', alignItems: 'center', gap: 'var(--spacing1)' }}>
                <Tooltip content="Followers settings" placement="bottom" portal>
                  <span style={{ position: 'relative', display: 'inline-flex' }}>
                    <Button iconOnly variant="ghost" size="xs" aria-label="Followers settings" onClick={() => setPriorityDraft(priority)}><SettingsIcon size={16} /></Button>
                  </span>
                </Tooltip>
                <Tooltip content="Sort" placement="bottom" portal><Button iconOnly variant="ghost" size="xs" aria-label="Sort"><SortIcon /></Button></Tooltip>
                <Tooltip content="Filter" placement="bottom" portal><Button iconOnly variant="ghost" size="xs" aria-label="Filter"><FilterIcon /></Button></Tooltip>
              </div>
            )}
            </div>
            {noAccess && (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <EmptyState icon="sharedinbox" title="You don't have access to this conversation" description="You no longer have access to its inbox, so it has been removed from Following. Ask an admin if you need it back." />
              </div>
            )}
            {channel === 'email' && selectedConv && selected && !noAccess && (
              <EmailConversation
                key={selected}
                subject={selectedConv.subject ?? 'No subject'}
                inboxEmail={`${inbox.label.toLowerCase().replace(/\s+/g, '')}@acme.com`}
                messages={emailThreads[selected] ?? []}
                after={rowsAfter(selected, (emailThreads[selected] ?? []).map((m) => m.id))}
                actions={SHOW_TOOLBAR_FOLLOW ? followControls('top') : undefined}
                belowSubject={<SummaryCard key={selected} firstMessage={(emailThreads[selected] ?? [])[0]?.body} reason={priority && priorityStyle === 'line' ? PRIORITY_REASONS[selected] : undefined} />}
                onSend={(text) => {
                  const id = selected
                  setEmailThreads((prev) => ({ ...prev, [id]: [...(prev[id] ?? []), { ...agentEmail(text), email: agentAddress.alex }] }))
                  scheduleEmailReply(customerAddress(selectedConv), color, (reply) => { setEmailThreads((prev) => ({ ...prev, [id]: [...(prev[id] ?? []), reply] })); customerMessage(id) })
                }}
              />
            )}
            {channel === 'slack' && selectedConv && selected && (
              <SlackConversation
                key={selected}
                name={selectedConv.name}
                channelName={selectedConv.slackChannel ?? 'support'}
                actions={<>{SHOW_TOOLBAR_FOLLOW && followControls('bottom')}<ConversationMenu /></>}
                avatarColor={color}
                items={slackThreads[selected] ?? []}
                after={rowsAfter(selected, (slackThreads[selected] ?? []).map((m) => m.id))}
                onSend={(text) => {
                  const id = selected
                  setSlackThreads((prev) => ({ ...prev, [id]: [...(prev[id] ?? []), agentMessage(text)] }))
                  scheduleSlackReply((reply) => setSlackThreads((prev) => ({ ...prev, [id]: [...(prev[id] ?? []), reply] })))
                }}
                onAddReaction={(mid, emoji) => setSlackThreads((prev) => ({ ...prev, [selected]: addReaction(prev[selected] ?? [], mid, emoji) }))}
                onRemoveReaction={(mid, emoji) => setSlackThreads((prev) => ({ ...prev, [selected]: removeReaction(prev[selected] ?? [], mid, emoji) }))}
                onDelete={(mid) => setSlackThreads((prev) => ({ ...prev, [selected]: deleteMessage(prev[selected] ?? [], mid) }))}
              />
            )}
            {channel === 'voice' && selectedConv?.voice && selected && !noAccess && (
              <VoiceConversation
                key={selected}
                name={selectedConv.name}
                voice={selectedConv.voice}
                avatarColor={color}
                assignedBy={assigneeOf(selected) === ME ? 'Jim Halpert' : undefined}
                activity={activity[selected]}
              />
            )}
            {isChat(channel) && selectedConv && selected && (
              <ChatConversation
                key={selected}
                channel={channel}
                name={selectedConv.name}
                actions={<>{SHOW_TOOLBAR_FOLLOW && followControls('bottom')}<ConversationMenu /></>}
                avatarColor={color}
                items={threads[selected] ?? []}
                after={rowsAfter(selected, (threads[selected] ?? []).filter((m) => m.kind === 'message').map((m) => m.id))}
                onSend={(text) => {
                  const id = selected
                  setThreads((prev) => ({ ...prev, [id]: [...(prev[id] ?? []), { id: String((prev[id]?.length ?? 0) + 1), kind: 'message', from: 'agent', agentName: 'Perry', text, time: nowLabel(), status: channel === 'whatsapp' ? 'sent' : undefined }] }))
                  // The customer answers a moment later, to mimic a conversation.
                  scheduleUserReply((reply) => setThreads((prev) => ({ ...prev, [id]: [...(prev[id] ?? []), reply] })))
                }}
              />
            )}
          </div>
        )}
      </PageLayout>
      {priorityDraft !== null && (
        // HOT's Modal is only the dialog box, so it sits in a dimmed, centred overlay (prototype only).
        <div role="presentation" style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <style>{`@keyframes fc-modal-dim { from { opacity: 0 } to { opacity: 0.4 } } @keyframes fc-modal-in { from { opacity: 0; transform: scale(0.96) } to { opacity: 1; transform: none } } @media (prefers-reduced-motion: reduce) { .fc-modal-dim, .fc-modal-in { animation: none !important } }`}</style>
        <div className="fc-modal-dim" aria-hidden="true" onClick={() => setPriorityDraft(null)} style={{ position: 'absolute', inset: 0, background: 'var(--slateTextTitle)', opacity: 0.4, animation: 'fc-modal-dim 200ms cubic-bezier(0.16, 1, 0.3, 1)' }} />
        <div className="fc-modal-in" style={{ position: 'relative', animation: 'fc-modal-in 280ms cubic-bezier(0.16, 1, 0.3, 1)' }}>
        <Modal
          title="Followers settings"
          width={500}
          onClose={() => setPriorityDraft(null)}
          actions={<>
            {/* A text link, not a button (HOT has no link button). */}
            <button type="button" onClick={() => { setPriority(''); setFollowed((p) => p.filter((x) => !PRIORITY_SAMPLE_IDS.includes(x))); setPriorityDraft(null) }} style={{ marginRight: 'auto', padding: 0, border: 0, background: 'none', cursor: 'pointer', font: 'var(--text-body-md-regular)', color: 'var(--primaryBorderDefault)' }}>Turn off prioritization</button>
            <Button variant="secondary" onClick={() => setPriorityDraft(null)}>Cancel</Button>
            <Button variant="primary" disabled={!priorityDraft.trim()} onClick={() => { const t = priorityDraft.trim(); setPriority(t); if (t) { setFollowed((p) => [...PRIORITY_SAMPLE_IDS.filter((x) => !p.includes(x)), ...p]); setHasFollowed(true) } setPriorityDraft(null) }}>Save</Button>
          </>}
        >
          <ModalText><span style={{ color: 'var(--slateTextBody)' }}>Describe the emails you want to prioritize</span></ModalText>
          <div style={{ marginTop: -12 }}>
            <Textarea fullWidth value={priorityDraft} onChange={(e) => setPriorityDraft(e.target.value)} placeholder="Customer is angry, asks for a refund, or wants to speak to a manager" helperText="Applies only to conversations you follow." />
          </div>
        </Modal>
        </div>
        </div>
      )}
      {priority && <PriorityStyleSwitch value={priorityStyle} onChange={setPriorityStyle} />}
      {SHOW_TOOLBAR_FOLLOW && <RosterPlacementSwitch value={placement} onChange={setPlacement} />}
      <BellDot show={alerts.some((a) => { const e = findConv(a.convId); return !a.read && (!e || !revoked.includes(keyOf(e.inbox))) })} />
      {bellOpen && <NotificationsPanel alerts={alerts.filter((a) => { const e = findConv(a.convId); return !e || !revoked.includes(keyOf(e.inbox)) })} onOpen={openAlert} onToggleRead={(t) => setAlerts((prev) => prev.map((x) => (x.id === t.id ? { ...x, read: !x.read } : x)))} onMarkAllRead={() => setAlerts((prev) => prev.map((a) => ({ ...a, read: true })))} onClose={() => { closeBell(); setNavValue('conversations') }} />}
    </div>
  )
}
