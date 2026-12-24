import { useMemo, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { ConversationCard } from '../../components/ConversationCard'
import { EmailEditor } from '../../components/EmailEditor'
import { EmailMessage } from '../../components/EmailMessage'
import { Input } from '../../components/Input'
import { Popover } from '../../components/Popover'
import { Tabs } from '../../components/Tabs'
import { Tag } from '../../components/Tag'
import { Textarea } from '../../components/Textarea'
import { Tooltip } from '../../components/Tooltip'
import { Icon } from '../../icons/Icon'
import { ConversationsSidebar } from '../../patterns/ConversationsSidebar'
import type { ConversationsSidebarSection } from '../../patterns/ConversationsSidebar'
import { channelViews, viewLibrary } from '../../patterns/ConversationsSidebar/data'
import { sampleSections } from '../../patterns/ConversationsSidebar/sampleData'
import { EmptyState } from '../../patterns/EmptyState'
import { MainNav } from '../../patterns/MainNav'
import { navSampleFooterItems, navSampleItems, navSampleUserMenu } from '../../patterns/MainNav/sampleData'
import { PageLayout } from '../../patterns/PageLayout'
import { FollowersField } from '../HomePage/FollowersRoster'
import type { Teammate } from '../HomePage/FollowersRoster'
import { HomeRightPanel } from '../HomePage/HomeRightPanel'
import type { HomePerson } from '../HomePage/HomeRightPanel'
import { homeData } from '../HomePage/homeData'
import type { HomeStatus } from '../HomePage/homeData'
import { DEFAULT_PROMPT, EXAMPLE_PROMPTS, initialPriorityConversations } from './priorityData'
import type { PriorityConversation } from './priorityData'
import { evaluatePriority } from './priorityLogic'
import type { PriorityMatch } from './priorityLogic'
import './PriorityPage.css'

type DesignOption = 'option1' | 'option2' | 'option3'
type ListFilter = 'all' | 'prioritized'

const ME = 'alex'
const PEOPLE: HomePerson[] = [
  { value: ME, label: 'Alex (you)', color: 'violet' },
  { value: 'adam', label: 'Adam', color: 'orange' },
  { value: 'amy', label: 'Amy', color: 'green' },
]

const TEAMMATES: Teammate[] = [
  { id: 'alex', name: 'Alex', color: 'violet', inboxes: ['email01'] },
  { id: 'adam', name: 'Adam', color: 'orange', inboxes: ['email01'] },
  { id: 'amy', name: 'Amy', color: 'green', inboxes: ['email01'] },
  { id: 'jim', name: 'Jim Halpert', color: 'lightBlue', inboxes: ['email01'] },
  { id: 'pam', name: 'Pam Beesly', color: 'red', inboxes: ['email01'] },
]

const flat = (t: string) => t.replace(/\s+/g, ' ').trim()

export function PriorityPage({ onNavigateHome }: { onNavigateHome?: () => void }) {
  const [option, setOption] = useState<DesignOption>('option1')
  const [conversations, setConversations] = useState<PriorityConversation[]>(initialPriorityConversations)
  const [followedIds, setFollowedIds] = useState<string[]>(() => initialPriorityConversations.map((c) => c.id))
  const [selectedId, setSelectedId] = useState<string>(initialPriorityConversations[0].id)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  // Natural-language prioritization state
  const [instruction, setInstruction] = useState<string>(DEFAULT_PROMPT)
  const [draftInstruction, setDraftInstruction] = useState<string>(DEFAULT_PROMPT)
  const [opt1RuleExpanded, setOpt1RuleExpanded] = useState(false)
  const [opt2PopoverOpen, setOpt2PopoverOpen] = useState(false)
  const opt2RuleBtnRef = useRef<HTMLSpanElement>(null)
  const [listFilter, setListFilter] = useState<ListFilter>('all')

  // Conversation view states (retaining Generate summary + Why prioritized?)
  const [summaryOpen, setSummaryOpen] = useState<Record<string, boolean>>({})
  const [whyOpen, setWhyOpen] = useState<Record<string, boolean>>({ 'prio-1': true })
  const [opt2ActivePanel, setOpt2ActivePanel] = useState<'none' | 'summary' | 'why'>('none')
  const [opt3WhyOpen, setOpt3WhyOpen] = useState(false)
  const opt3WhyRef = useRef<HTMLSpanElement>(null)
  const [expandedMessages, setExpandedMessages] = useState<Record<string, boolean>>({})
  const [replyOpen, setReplyOpen] = useState(false)
  const [simulatedReplySent, setSimulatedReplySent] = useState(false)
  // The right panel's tags on each conversation. Every one starts with Finance.
  const [panelTags, setPanelTags] = useState<Record<string, string[]>>({})
  const [teamFollowers, setTeamFollowers] = useState<Record<string, string[]>>({ 'prio-1': ['adam'], 'prio-2': ['amy'] })

  // Keep only Open & Pending followed conversations in Following (matching PRD §2)
  const visibleConversations = useMemo(
    () => conversations.filter((c) => followedIds.includes(c.id) && c.status !== 'closed'),
    [conversations, followedIds],
  )

  const matchesById = useMemo(() => {
    const map: Record<string, PriorityMatch | null> = {}
    for (const c of visibleConversations) {
      map[c.id] = evaluatePriority(instruction, c)
    }
    return map
  }, [visibleConversations, instruction])

  const prioritizedCount = useMemo(
    () => visibleConversations.filter((c) => !!matchesById[c.id]).length,
    [visibleConversations, matchesById],
  )

  const unseenCount = useMemo(
    () => visibleConversations.filter((c) => c.unread).length,
    [visibleConversations],
  )

  // List ordering / filtering per option
  const shownConversations = useMemo(() => {
    const base =
      option === 'option1' && listFilter === 'prioritized' && instruction.trim()
        ? visibleConversations.filter((c) => !!matchesById[c.id])
        : visibleConversations
    return base
  }, [visibleConversations, option, listFilter, instruction, matchesById])

  const prioritizedGroup = useMemo(
    () => visibleConversations.filter((c) => !!matchesById[c.id]),
    [visibleConversations, matchesById],
  )
  const otherGroup = useMemo(
    () => visibleConversations.filter((c) => !matchesById[c.id]),
    [visibleConversations, matchesById],
  )

  const selectedConv = visibleConversations.find((c) => c.id === selectedId) ?? visibleConversations[0]
  const selectedMatch = selectedConv ? matchesById[selectedConv.id] : null
  const isRuleActive = instruction.trim().length > 0

  const selectConversation = (id: string) => {
    setSelectedId(id)
    setReplyOpen(false)
    setOpt3WhyOpen(false)
    setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, unread: false } : c)))
  }

  const applyInstruction = (next: string) => {
    setInstruction(next)
    setDraftInstruction(next)
    if (!next.trim()) {
      setListFilter('all')
      setOpt2ActivePanel('none')
      setOpt3WhyOpen(false)
    }
    setOpt1RuleExpanded(false)
    setOpt2PopoverOpen(false)
  }

  const simulateIncomingEscalation = () => {
    if (simulatedReplySent) return
    setSimulatedReplySent(true)
    setConversations((prev) =>
      prev.map((c) =>
        c.id === 'prio-5'
          ? {
              ...c,
              unread: true,
              date: 'Just now',
              messages: [
                ...c.messages,
                {
                  id: `p5-m-${Date.now()}`,
                  from: 'customer',
                  email: c.email,
                  avatarColor: c.messages[0]?.avatarColor ?? 'red',
                  time: 'Just now',
                  body: 'Following up again — this is holding up our month-end close. Can I please speak to a manager right away?',
                },
              ],
            }
          : c,
      ),
    )
  }

  // Sidebar matching HomePage, anchored on Following
  const sidebarSections = useMemo<ConversationsSidebarSection[]>(() => {
    const base = sampleSections(true, ['email'])
    return base.map((sec, idx) => {
      if (idx === 0) {
        return {
          ...sec,
          items: sec.items.flatMap((it) => {
            if (it.label === 'Personal') return [{ ...it, views: undefined }]
            if (it.id !== 'my-work') return [it]
            return [
              { ...it, count: '3', views: it.views?.map((v) => ({ ...v, count: 3 })) },
              { id: 'following', label: 'Following', icon: 'view2' as const, count: unseenCount ? String(unseenCount) : undefined },
            ]
          }),
        }
      }
      if (sec.title === 'Shared Inbox') {
        return {
          ...sec,
          items: [
            {
              id: 'email01',
              label: 'Email',
              icon: 'mailbox',
              defaultExpanded: true,
              views: channelViews.email.map((key) => {
                const v = viewLibrary[key]
                return { id: `email01-${v.id}`, label: v.label, icon: v.icon, count: v.hasCount ? 4 : undefined }
              }),
            },
          ],
        }
      }
      return sec
    })
  }, [unseenCount])

  const renderCard = (c: PriorityConversation) => {
    const match = matchesById[c.id]
    const lastMsg = c.messages[c.messages.length - 1]
    const preview = lastMsg ? flat(lastMsg.body) : c.subject
    const replied = lastMsg?.from === 'agent'

    // Option 3 uses ConversationCard's native Tag slot for discreet priority indication
    const tags =
      option === 'option3' && match
        ? [{ label: 'Prioritized', color: 'violet' as const }]
        : undefined

    const slotClass =
      option === 'option1' && match
        ? 'pr-cardSlot pr-cardSlot--tinted'
        : 'pr-cardSlot'

    return (
      <div key={c.id} className={slotClass}>
        <div role="button" tabIndex={0} onClick={() => selectConversation(c.id)} onKeyDown={(e) => { if (e.key === 'Enter') selectConversation(c.id) }}>
          <ConversationCard
            name={c.name}
            date={c.date}
            preview={preview}
            channel="email"
            replied={replied}
            selected={selectedConv?.id === c.id}
            unread={c.unread}
            tags={tags}
          />
        </div>
        {option === 'option1' && match && (
          <div className="pr-cardSlot__badgeBar">
            <span className="pr-priorityPill">
              <Icon name="ai" size={14} />
              <span>{match.signalLabel}</span>
            </span>
            <span className="pr-priorityReasonLine">{match.quote}</span>
          </div>
        )}
        {option === 'option2' && match && (
          <div className="pr-cardSlot__badgeBar">
            <Tag color="violet" iconLeft={<Icon name="boltfilled" size={14} />}>{match.signalLabel}</Tag>
          </div>
        )}
      </div>
    )
  }

  const allExpanded = selectedConv
    ? selectedConv.messages.every((m, idx) => expandedMessages[m.id] ?? idx === selectedConv.messages.length - 1)
    : false

  const toggleAllMessages = () => {
    if (!selectedConv) return
    const next = !allExpanded
    setExpandedMessages((prev) => ({
      ...prev,
      ...Object.fromEntries(selectedConv.messages.map((m) => [m.id, next])),
    }))
  }

  return (
    <div className="pr-shell">
      <PageLayout
        variant="home"
        sidebarCollapsed={sidebarCollapsed}
        nav={
          <MainNav
            items={navSampleItems}
            footerItems={navSampleFooterItems}
            value="conversations"
            onChange={(id) => {
              if (id === 'conversations' && onNavigateHome) onNavigateHome()
            }}
            user={{ initial: 'A', name: 'Alex' }}
            userMenu={navSampleUserMenu}
          />
        }
        sidebar={
          <ConversationsSidebar
            sections={sidebarSections}
            value="following"
            onChange={(id) => {
              if (id !== 'following' && onNavigateHome) onNavigateHome()
            }}
          />
        }
        rightPanel={
          selectedConv ? (
            <HomeRightPanel
              inboxName={selectedConv.inbox}
              coAssignee
              customFields={homeData.customFields}
              contact={{ name: selectedConv.name, email: selectedConv.email }}
              status={selectedConv.status}
              onStatusChange={(nextStatus: HomeStatus) =>
                setConversations((prev) => prev.map((c) => (c.id === selectedConv.id ? { ...c, status: nextStatus } : c)))
              }
              people={PEOPLE}
              tags={panelTags[selectedConv.id] ?? ['finance']}
              onTagsChange={(t) => setPanelTags((p) => ({ ...p, [selectedConv.id]: t }))}
              followers={
                <FollowersField
                  followers={[...(followedIds.includes(selectedConv.id) ? [ME] : []), ...(teamFollowers[selectedConv.id] ?? [])]}
                  me={ME}
                  teammates={TEAMMATES}
                  inboxKey="email01"
                  onAdd={(id) => {
                    if (id === ME) setFollowedIds((p) => (p.includes(selectedConv.id) ? p : [selectedConv.id, ...p]))
                    else setTeamFollowers((p) => ({ ...p, [selectedConv.id]: [...(p[selectedConv.id] ?? []), id] }))
                  }}
                  onRemove={(id) => {
                    if (id === ME) setFollowedIds((p) => p.filter((x) => x !== selectedConv.id))
                    else setTeamFollowers((p) => ({ ...p, [selectedConv.id]: (p[selectedConv.id] ?? []).filter((x) => x !== id) }))
                  }}
                />
              }
              assignee={selectedConv.assignee}
              onAssigneeChange={(v) => setConversations((prev) => prev.map((c) => (c.id === selectedConv.id ? { ...c, assignee: v } : c)))}
              coAssigneeValue={selectedConv.coAssignee}
              onCoAssigneeChange={(v) => setConversations((prev) => prev.map((c) => (c.id === selectedConv.id ? { ...c, coAssignee: v } : c)))}
            />
          ) : undefined
        }
      >
        <div className="pr-workspace">
          {/* LEFT: FOLLOWING LIST WITH NL RULE ENTRY */}
          <section className="pr-list" aria-label="Following list">
            <div className="pr-list__header">
              <div className="pr-list__titleRow">
                <Tooltip content={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}>
                  <Button
                    iconOnly
                    variant="ghost"
                    size="xs"
                    aria-label={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
                    onClick={() => setSidebarCollapsed((v) => !v)}
                  >
                    <Icon name="collapseview" size={16} />
                  </Button>
                </Tooltip>
                <div className="pr-list__titles">
                  <h1 className="pr-list__title">Following</h1>
                  <span className="pr-list__subtitle">Personal watch list</span>
                </div>
              </div>

              <div className="pr-list__headerActions">
                <Tooltip content={simulatedReplySent ? 'Simulated escalation already added to Erin Hannon' : 'Simulate new customer escalation reply on Erin Hannon'}>
                  <Button
                    iconOnly
                    size="xs"
                    variant="ghost"
                    disabled={simulatedReplySent}
                    aria-label="Simulate incoming escalation"
                    onClick={simulateIncomingEscalation}
                  >
                    <Icon name="refresh" size={16} />
                  </Button>
                </Tooltip>

                {option === 'option2' && (
                  <>
                    <span ref={opt2RuleBtnRef} style={{ display: 'inline-flex' }}>
                      <Button
                        size="xs"
                        variant={isRuleActive ? 'secondary-filled' : 'secondary'}
                        iconLeft={<Icon name="ai" size={16} />}
                        onClick={() => {
                          setDraftInstruction(instruction)
                          setOpt2PopoverOpen((o) => !o)
                        }}
                      >
                        {isRuleActive ? `Priority (${prioritizedCount})` : 'Priority'}
                      </Button>
                    </span>
                    <Popover open={opt2PopoverOpen} onClose={() => setOpt2PopoverOpen(false)} anchorRef={opt2RuleBtnRef} placement="bottom-end">
                      <div className="pr-popoverRule">
                        <div className="pr-popoverRule__head">
                          <span className="pr-popoverRule__title">
                            <span className="pr-aiIcon"><Icon name="ai" size={16} /></span>
                            Personal AI priority
                          </span>
                          <Button iconOnly size="xs" variant="ghost" aria-label="Close" onClick={() => setOpt2PopoverOpen(false)}>
                            <Icon name="close" size={14} />
                          </Button>
                        </div>
                        <Textarea
                          label="Tell AI what to highlight in Following"
                          placeholder="e.g. Prioritize when someone asks to speak to a manager"
                          value={draftInstruction}
                          onChange={(e) => setDraftInstruction(e.target.value)}
                          fullWidth
                        />
                        <div className="pr-ruleBox__chips">
                          {EXAMPLE_PROMPTS.slice(0, 3).map((ex) => (
                            <button key={ex} type="button" className="pr-chip" onClick={() => setDraftInstruction(ex)}>
                              {ex.replace(/^Prioritize (conversations where the customer |when )?/i, '')}
                            </button>
                          ))}
                        </div>
                        <div className="pr-ruleBox__actions">
                          <Button size="xs" variant="ghost" onClick={() => applyInstruction('')}>
                            Turn off
                          </Button>
                          <Button size="xs" variant="primary" onClick={() => applyInstruction(draftInstruction)}>
                            Apply rule
                          </Button>
                        </div>
                      </div>
                    </Popover>
                  </>
                )}
              </div>
            </div>

            {/* OPTION 1: Collapsible NL rule bar + Filter tabs */}
            {option === 'option1' && (
              <>
                <div className="pr-ruleBox">
                  {!opt1RuleExpanded ? (
                    <div className="pr-ruleBox__row">
                      <button
                        type="button"
                        className={`pr-ruleBox__summaryBtn${isRuleActive ? ' pr-ruleBox__summaryBtn--active' : ''}`}
                        onClick={() => {
                          setDraftInstruction(instruction)
                          setOpt1RuleExpanded(true)
                        }}
                      >
                        <span className="pr-aiIcon"><Icon name="ai" size={14} /></span>
                        <span className="pr-ruleBox__summaryText">
                          {isRuleActive ? instruction : 'Tell AI what to prioritize in Following…'}
                        </span>
                        <Icon name="edit" size={14} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <Textarea
                        label="Prioritization instruction (optional)"
                        placeholder="e.g. Prioritize when someone asks to speak to a manager"
                        value={draftInstruction}
                        onChange={(e) => setDraftInstruction(e.target.value)}
                        fullWidth
                      />
                      <div className="pr-ruleBox__chips">
                        {EXAMPLE_PROMPTS.map((ex) => (
                          <button key={ex} type="button" className="pr-chip" onClick={() => setDraftInstruction(ex)}>
                            {ex.replace(/^Prioritize (conversations where the customer |when )?/i, '')}
                          </button>
                        ))}
                      </div>
                      <div className="pr-ruleBox__actions">
                        <Button size="xs" variant="ghost" onClick={() => applyInstruction('')}>
                          Clear & turn off
                        </Button>
                        <div style={{ display: 'flex', gap: 'var(--spacing1)' }}>
                          <Button size="xs" variant="secondary" onClick={() => setOpt1RuleExpanded(false)}>
                            Cancel
                          </Button>
                          <Button size="xs" variant="primary" onClick={() => applyInstruction(draftInstruction)}>
                            Apply
                          </Button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
                {isRuleActive && (
                  <div className="pr-filterRow">
                    <Tabs
                      variant="filled"
                      value={listFilter}
                      onChange={(v: string) => setListFilter(v as ListFilter)}
                      tabs={[
                        { value: 'all', label: `All (${visibleConversations.length})` },
                        { value: 'prioritized', label: `Prioritized (${prioritizedCount})` },
                      ]}
                    />
                  </div>
                )}
              </>
            )}

            {/* OPTION 3: Always-visible slim 1-line natural-language input */}
            {option === 'option3' && (
              <div className="pr-ruleBox">
                <Input
                  size="sm"
                  fullWidth
                  prefix={<span className="pr-aiIcon"><Icon name="ai" size={14} /></span>}
                  placeholder="Prioritize when… (blank = off)"
                  value={instruction}
                  onChange={(e) => {
                    setInstruction(e.target.value)
                    setDraftInstruction(e.target.value)
                  }}
                  action={instruction ? { label: 'Clear', onClick: () => applyInstruction('') } : undefined}
                />
                <div className="pr-ruleBox__chips">
                  {EXAMPLE_PROMPTS.slice(0, 3).map((ex) => (
                    <button key={ex} type="button" className="pr-chip" onClick={() => applyInstruction(ex)}>
                      {ex.replace(/^Prioritize (conversations where the customer |when )?/i, '')}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Conversation cards */}
            <div className="pr-list__scroll">
              {visibleConversations.length === 0 ? (
                <div style={{ padding: 'var(--spacing6)' }}>
                  <EmptyState icon="email" title="No followed conversations" description="Follow a conversation to see it here." />
                </div>
              ) : option === 'option2' && isRuleActive ? (
                <>
                  <div className="pr-list__groupHeader pr-list__groupHeader--priority">
                    <span>Needs your attention</span>
                    <span>{prioritizedGroup.length}</span>
                  </div>
                  {prioritizedGroup.length === 0 ? (
                    <div className="pr-aiMeta" style={{ padding: 'var(--spacing3)' }}>
                      No followed conversations match this instruction yet.
                    </div>
                  ) : (
                    prioritizedGroup.map(renderCard)
                  )}
                  <div className="pr-list__groupHeader">
                    <span>All other followed</span>
                    <span>{otherGroup.length}</span>
                  </div>
                  {otherGroup.map(renderCard)}
                </>
              ) : shownConversations.length === 0 ? (
                <div className="pr-aiMeta" style={{ padding: 'var(--spacing4)' }}>
                  No followed conversations match "{instruction}".
                </div>
              ) : (
                shownConversations.map(renderCard)
              )}
            </div>
          </section>

          {/* RIGHT-CENTER: EMAIL CONVERSATION VIEW */}
          <main className="pr-threadPane" aria-label="Conversation">
            {!selectedConv ? (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <EmptyState icon="email" title="Select a conversation" description="Pick a followed conversation to inspect it." />
              </div>
            ) : (
              <>
                <header className="pr-subjectBar">
                  <div className="pr-subjectBar__left">
                    <h2 className="pr-subjectBar__title">{selectedConv.subject}</h2>

                    {/* OPTION 3: Compact pill right in the Subject bar + Popover (leaves Generate summary undisturbed) */}
                    {option === 'option3' && selectedMatch && (
                      <>
                        <span ref={opt3WhyRef} style={{ display: 'inline-flex', flex: 'none' }}>
                          <button
                            type="button"
                            className="pr-priorityPill pr-priorityPill--btn"
                            aria-expanded={opt3WhyOpen}
                            onClick={() => setOpt3WhyOpen((o) => !o)}
                          >
                            <Icon name="ai" size={14} />
                            <span>Prioritized · Why?</span>
                            <Icon name={opt3WhyOpen ? 'chevrontop' : 'chevrondown'} size={14} />
                          </button>
                        </span>
                        <Popover open={opt3WhyOpen} onClose={() => setOpt3WhyOpen(false)} anchorRef={opt3WhyRef} placement="bottom-start">
                          <div className="pr-whyPopover">
                            <div className="pr-popoverRule__head">
                              <span className="pr-popoverRule__title">
                                <span className="pr-aiIcon"><Icon name="ai" size={16} /></span>
                                Why prioritized?
                              </span>
                              <Tag color="violet">{selectedMatch.signalLabel}</Tag>
                            </div>
                            <p className="text-body-sm-regular" style={{ margin: 0, color: 'var(--slateTextBody)' }}>
                              {selectedMatch.reason}
                            </p>
                            <blockquote className="pr-quote">“{selectedMatch.quote}”</blockquote>
                            <span className="pr-aiMeta">Matched message from {selectedConv.name} · {selectedMatch.messageTime}</span>
                          </div>
                        </Popover>
                      </>
                    )}
                  </div>

                  <div className="pr-subjectBar__actions">
                    <Tooltip content={followedIds.includes(selectedConv.id) ? 'Unfollow' : 'Follow'}>
                      <Button
                        iconOnly
                        size="xs"
                        variant={followedIds.includes(selectedConv.id) ? 'secondary-filled' : 'ghost'}
                        aria-label={followedIds.includes(selectedConv.id) ? 'Unfollow' : 'Follow'}
                        onClick={() => setFollowedIds((p) => (p.includes(selectedConv.id) ? p.filter((x) => x !== selectedConv.id) : [selectedConv.id, ...p]))}
                      >
                        <Icon name="view2" size={16} />
                      </Button>
                    </Tooltip>
                    <span className="pr-divider" />
                    <Tooltip content="Reply">
                      <Button iconOnly size="xs" variant="ghost" aria-label="Reply" onClick={() => setReplyOpen(true)}>
                        <Icon name="reply" size={16} />
                      </Button>
                    </Tooltip>
                    <Tooltip content="Reply all">
                      <Button iconOnly size="xs" variant="ghost" aria-label="Reply all" onClick={() => setReplyOpen(true)}>
                        <Icon name="replyall" size={16} />
                      </Button>
                    </Tooltip>
                    <Tooltip content="Forward">
                      <Button iconOnly size="xs" variant="ghost" aria-label="Forward">
                        <Icon name="forward" size={16} />
                      </Button>
                    </Tooltip>
                    <Tooltip content={allExpanded ? 'Collapse all' : 'Expand all'}>
                      <Button iconOnly size="xs" variant="ghost" aria-label={allExpanded ? 'Collapse all' : 'Expand all'} onClick={toggleAllMessages}>
                        <Icon name={allExpanded ? 'collapse' : 'expand'} size={16} />
                      </Button>
                    </Tooltip>
                  </div>
                </header>

                <div className="pr-threadScroll">
                  {/* OPTION 1: Retained Generate summary + Stacked expandable Why prioritized? banner below it */}
                  {option === 'option1' && (
                    <>
                      <div className="pr-aiCard">
                        <div className="pr-aiCard__header">
                          <button
                            type="button"
                            className="pr-aiCard__trigger"
                            aria-expanded={!!summaryOpen[selectedConv.id]}
                            onClick={() => setSummaryOpen((p) => ({ ...p, [selectedConv.id]: !p[selectedConv.id] }))}
                          >
                            <Icon name="aisummarizer" size={16} />
                            <span>Generate summary</span>
                          </button>
                          <Icon name={summaryOpen[selectedConv.id] ? 'chevrontop' : 'chevrondown'} size={14} />
                        </div>
                        {summaryOpen[selectedConv.id] && (
                          <div className="pr-aiCard__body">
                            <ul className="pr-summaryList">
                              {selectedConv.summary.map((line) => <li key={line}>{line}</li>)}
                            </ul>
                          </div>
                        )}
                      </div>

                      {selectedMatch && (
                        <div className="pr-aiCard pr-aiCard--priority">
                          <div className="pr-aiCard__header">
                            <button
                              type="button"
                              className="pr-aiCard__trigger"
                              aria-expanded={!!whyOpen[selectedConv.id]}
                              onClick={() => setWhyOpen((p) => ({ ...p, [selectedConv.id]: !p[selectedConv.id] }))}
                            >
                              <span className="pr-aiIcon"><Icon name="ai" size={16} /></span>
                              <span style={{ color: 'var(--primaryPurpleTextLabel)' }}>Why prioritized?</span>
                              <Tag color="violet">{selectedMatch.signalLabel}</Tag>
                            </button>
                            <Icon name={whyOpen[selectedConv.id] ? 'chevrontop' : 'chevrondown'} size={14} />
                          </div>
                          {whyOpen[selectedConv.id] && (
                            <div className="pr-aiCard__body">
                              <p className="text-body-sm-regular" style={{ margin: 0, color: 'var(--slateTextBody)' }}>
                                {selectedMatch.reason}
                              </p>
                              <blockquote className="pr-quote">“{selectedMatch.quote}”</blockquote>
                              <span className="pr-aiMeta">Matched message · {selectedMatch.messageTime}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {/* OPTION 2: Unified container sharing Generate summary + Why prioritized? in one bar */}
                  {option === 'option2' && (
                    <div className={`pr-aiCard${opt2ActivePanel === 'why' && selectedMatch ? ' pr-aiCard--priority' : ''}`}>
                      <div className="pr-aiCard__header">
                        <button
                          type="button"
                          className="pr-aiCard__trigger"
                          aria-expanded={opt2ActivePanel === 'summary'}
                          onClick={() => setOpt2ActivePanel((p) => (p === 'summary' ? 'none' : 'summary'))}
                        >
                          <Icon name="aisummarizer" size={16} />
                          <span>Generate summary</span>
                        </button>
                        {selectedMatch && (
                          <div className="pr-unifiedBar__right">
                            <span className="pr-divider" />
                            <button
                              type="button"
                              className={`pr-unifiedBar__subtab${opt2ActivePanel === 'why' ? ' pr-unifiedBar__subtab--open' : ''}`}
                              aria-expanded={opt2ActivePanel === 'why'}
                              onClick={() => setOpt2ActivePanel((p) => (p === 'why' ? 'none' : 'why'))}
                            >
                              <Icon name="ai" size={14} />
                              <span>Prioritized · Why?</span>
                              <Icon name={opt2ActivePanel === 'why' ? 'chevrontop' : 'chevrondown'} size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                      {opt2ActivePanel === 'summary' && (
                        <div className="pr-aiCard__body">
                          <ul className="pr-summaryList">
                            {selectedConv.summary.map((line) => <li key={line}>{line}</li>)}
                          </ul>
                        </div>
                      )}
                      {opt2ActivePanel === 'why' && selectedMatch && (
                        <div className="pr-aiCard__body">
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--spacing2)' }}>
                            <span className="text-body-sm-medium" style={{ color: 'var(--primaryPurpleTextLabel)' }}>
                              {selectedMatch.signalLabel}
                            </span>
                            <span className="pr-aiMeta">{selectedMatch.messageTime}</span>
                          </div>
                          <p className="text-body-sm-regular" style={{ margin: 0, color: 'var(--slateTextBody)' }}>
                            {selectedMatch.reason}
                          </p>
                          <blockquote className="pr-quote">“{selectedMatch.quote}”</blockquote>
                        </div>
                      )}
                    </div>
                  )}

                  {/* OPTION 3: Pure Generate summary bar undisturbed (Why prioritized? lives in the subject bar above) */}
                  {option === 'option3' && (
                    <div className="pr-aiCard">
                      <div className="pr-aiCard__header">
                        <button
                          type="button"
                          className="pr-aiCard__trigger"
                          aria-expanded={!!summaryOpen[selectedConv.id]}
                          onClick={() => setSummaryOpen((p) => ({ ...p, [selectedConv.id]: !p[selectedConv.id] }))}
                        >
                          <Icon name="aisummarizer" size={16} />
                          <span>Generate summary</span>
                        </button>
                        <Icon name={summaryOpen[selectedConv.id] ? 'chevrontop' : 'chevrondown'} size={14} />
                      </div>
                      {summaryOpen[selectedConv.id] && (
                        <div className="pr-aiCard__body">
                          <ul className="pr-summaryList">
                            {selectedConv.summary.map((line) => <li key={line}>{line}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Messages */}
                  <div className="pr-messages">
                    {selectedConv.messages.map((m, idx) => {
                      const isExpanded = expandedMessages[m.id] ?? idx === selectedConv.messages.length - 1
                      return (
                        <EmailMessage
                          key={m.id}
                          sender={m.email}
                          avatarColor={m.avatarColor}
                          time={m.time}
                          body={m.body}
                          to={`${selectedConv.inbox.toLowerCase()}@acme.com`}
                          expanded={isExpanded}
                          onToggle={() => setExpandedMessages((p) => ({ ...p, [m.id]: !isExpanded }))}
                          onReply={() => setReplyOpen(true)}
                          onForward={() => {}}
                        />
                      )
                    })}
                  </div>

                  {replyOpen && (
                    <div className="pr-editorWrap">
                      <EmailEditor
                        recipient={selectedConv.email}
                        placeholder="Write a reply…"
                        onDiscard={() => setReplyOpen(false)}
                        onSend={(text) => {
                          if (!text.trim()) return
                          setConversations((prev) =>
                            prev.map((c) =>
                              c.id === selectedConv.id
                                ? {
                                    ...c,
                                    messages: [
                                      ...c.messages,
                                      {
                                        id: `reply-${Date.now()}`,
                                        from: 'agent',
                                        email: 'alex@acme.com',
                                        avatarColor: 'lightBlue',
                                        time: 'Just now',
                                        body: text,
                                      },
                                    ],
                                  }
                                : c,
                            ),
                          )
                          setReplyOpen(false)
                        }}
                      />
                    </div>
                  )}
                </div>
              </>
            )}
          </main>
        </div>
      </PageLayout>

      {/* Prototype Option Switcher */}
      <div className="pr-optionSwitcher">
        <span className="pr-optionSwitcher__label">Phase E layout</span>
        <Tabs
          variant="filled"
          value={option}
          onChange={(v: string) => setOption(v as DesignOption)}
          tabs={[
            { value: 'option1', label: '1 · Stacked banner' },
            { value: 'option2', label: '2 · Unified + grouped' },
            { value: 'option3', label: '3 · Subject pill + tag' },
          ]}
        />
      </div>
    </div>
  )
}
