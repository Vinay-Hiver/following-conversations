# Following Conversations in Omni

# Why Following exists

“I want to see what happens next without owning the case. If it needs me again, I’ll decide whether to step in.”

At Numera, Angela gives input and steps away. She wants the conversation to come back when either the client or the accounting manager replies. At Inkle, Diana de-escalates a case and hands it back, but still wants to know if she needs to step in again. Following is for watching. My Work is for work I own or need to contribute to. Neither substitutes for the other.

[Customer workflows, call excerpts and competitor comparisons](https://docs.google.com/document/d/1RuLmSVTG3IKQUOLreF_5QBIX--lfReQzeY3Igv7zg58/edit?tab=t.0)

# Design scope after the December 8–9 reviews

- **Core:** Self-follow and unfollow across all shared inbox channels. Following is a personal watch list, not ownership, an approval request, or a way to grant access. Personal Inbox is out.
- **Native tickets:** Design both conversation follow and native-ticket follow. The ticket is one unit in Following; the first shipping milestone is not set.
- **Design and size:** Include a follower roster, adding eligible teammates and optional personal AI prioritization in the design review. Shipping scope, permissions and AI eligibility still need decisions; none is a date commitment.

# 1. Follow and unfollow

- Use the eye in the conversation toolbar to follow or unfollow the selected inbox copy. No confirmation dialog. Show the same state in the inbox, My Work, saved views and Following. If the action fails, retain the previous state and let the user retry.
- Show one personal Following tab below My Work in the current account after the first successful follow. My Work stays the default. Keep Following visible with an empty state after the last item is unfollowed. The tab and follow state persist across reloads and sign-in.
- Reuse existing conversation cards and tags. Show inbox and status in the details panel. Open the full conversation under existing permissions.
- Add one internal activity entry on the correct inbox copy for a successful Follow or Unfollow. Failed attempts and repeats that do not change the state do not add entries.
- Following is separate from assignment and co-assignment. A conversation can appear in both My Work and Following. Removing co-assignment does not remove the follow if the user retains the required access.

# 2. What appears in Following and what the count means

**Show Open and Pending followed items.** Closed items leave the active list without losing the follow. When a followed item reopens, bring it to the top and give it unseen-activity treatment, even when there is no new message. Use the time of the reopen, not the age of the last message. Notes & Activity should explain the status change when opened. This behavior is for Following; changes to Mine or other queues are not part of this scope.

**Count followed items with unseen activity, not updates or total follows.** Five new messages in one followed thread and one each in two others show **3, not 7**. A status-only reopen is one unseen item. If a new message reopens the same item, it still counts once. A new follow with no new activity adds nothing. The follower can clear the signal by viewing the update without archiving it or taking ownership.

| Channel | Activity that can make a followed conversation unread |
| --- | --- |
| Email | A new unseen email in the thread |
| Live Chat | A new unseen chat message |
| WhatsApp | A new unseen WhatsApp message |
| SMS | A new unseen SMS |
| Slack | A new unseen Slack message in the thread |
| Voice | Unseen completed call or voicemail is the working minimum. The Dec 9 call also mentioned missed calls without voicemail; confirm whether those should count before locking Voice behavior. One call and its voicemail or later transcript must not count twice. |

Closing, moving to Pending, overdue SLAs, prioritization, internal notes and assignment changes do not themselves increment the count. **Open for design and Engineering:** how Following’s personal unseen signal works alongside the existing shared Inbox read state, including Mark as unread and following an already-unread item. Do not require changing shared Inbox read behavior to deliver this design.

# 3. Following a native ticket

- **Follow a conversation:** Watch new activity in that channel thread. If it belongs to a ticket, its effective status is the ticket’s status; other threads’ messages are outside that conversation follow. **Follow a native ticket:** Watch its effective status and new activity across all member conversations the follower can access, even across channels. A Linked Conversations reference alone is not membership.
- **Conversion to a one-conversation ticket:** Previous carryover direction was to preserve the watch when converting. Confirm how the current lifecycle represents the follow at conversion, without requiring the follower to start over.
- **Adding to a ticket with other conversations:** Confirm how a prior conversation follow behaves when that thread is added to an existing multi-conversation ticket or merged into one. The prior draft proposed carrying it to the resulting ticket; whether that should expand the watch in this case is still an explicit lifecycle decision.
- **Unfollow the ticket:** Remove coverage that came from following the ticket. Confirm what happens to an independently followed member thread as part of the overlap design.
- Show a followed ticket as one row and count it once whether one or five member conversations have unseen activity. Open the ticket to see the accessible conversations. If the user also follows one of its threads separately, do not double count or notify for the same event; display and clear behavior are open.
- Ticket status controls whether the ticket appears in Following. Following a ticket does not grant access to restricted conversations or expose their content.

# 4. What should interrupt a follower?

**Working proposal, not a signed-off trigger list:** Bell for close, reopen, first-response SLA overdue and resolution SLA overdue. An overdue SLA is worth surfacing so the follower can intervene. Routine replies, notes, assignments, tags and moves to Pending stay quiet. A reply-driven reopen can make one item unseen and send one bell alert for reopening, not a separate alert for the reply.

Use the existing assignment, co-assignment and direct mention behavior. If an existing alert already covers the same event, suppress the follower duplicate. How to label the reason in the bell (for example, “You follow this conversation”) remains a design decision. No standalone follower email or push in this proposal.

Sushil separated **inactivity and sentiment alerts** from the unread count. Verify what Omni already supports for time since last response, which reply starts or clears the timer, and whether an automation can notify a recipient only about conversations they follow. Verify the supported route for sentiment before committing it.

# 5. Personal prioritization within Following

**“Of the conversations I already follow, show me which ones may need more of my attention.”**

- Use **one optional free-text field** for a personal instruction, not a checklist or a new automation builder. Example: “Prioritize conversations where the customer asks for a manager or says they’re considering switching providers.” Leaving the field blank turns this prioritization off; Following still works.
- Use a discreet marker distinct from unread styling. Explain the match in a short, expandable **Why prioritized?** affordance at the conversation level, above messages rather than inside one. Keep the full Following list available. This changes neither the unread counter nor the bell, access, ownership or who follows an item.
- Design for fresh eligible updates. The prototype’s sample arrivals and default instruction are demo mechanics, not production behavior. **Open:** confirm Omni AI opt-in with Akash; decide control placement for eligible users, whether a non-AI alternative is needed, filter/tab placement, manual priority, marker lifetime, retrospective evaluation, and eligible channel content. Available Voice transcripts are a candidate input, not an extra unread event or a shipping commitment.

# 6. Follower roster, permissions and QA

**Design and size the full flow:** Show who follows the item and let a user select teammates who already have appropriate inbox access. For those teammates, the item appears in Following and never in My Work just because they were added. They can unfollow themselves. Compare a toolbar dropdown with a right-panel section near co-assignees. Confirm who can see the roster, who can add or remove others, notification and audit behavior when someone is added, and which parts ship after Engineering sizes them. Do not use this to bring in a person who lacks access.

**Separate future work:** Collaborators contribute input, sometimes across inboxes; they are not followers or co-assignees by default. Keep cross-inbox collaboration, approvals and changes to My Work outside this proposal.

- Shared inbox access is required for a conversation follow; access through co-assignment alone does not qualify. A follow belongs to the selected inbox copy and account. A separate copy does not inherit it. If the followed copy is removed or access is lost, hide it and stop future or queued follower alerts. Old links and previews must respect current access. **Open:** whether restored inbox access restores the follow; the previous recommendation was to require a fresh follow.
- Verify first and last follow, no confirmation pop-up, matching controls across entry points, persistence, failed actions and deduplicated activity.
- Verify one unseen item per thread or ticket, separate follower/shared read behavior, and no duplicate Voice count when a recording or transcript arrives. Test status-only reopen at the top, reply-driven reopen, and closure retaining the follow.
- Verify single-thread conversion, adding a followed thread to an existing ticket, and following both ticket and thread. Include lost access, restricted member threads and which independent follows remain after unfollow.
- For bell testing, use the final event list and include a reply-driven reopen and an assignment alert for the same event. For the roster, test eligible and ineligible teammates, no access or ownership change, and self-unfollow after being added. For AI, verify blank or ineligible settings leave the core Following experience unchanged.

# Design handoff and open decisions

1. **Vinay:** update the existing designs from this brief. Cover self-follow, first-use and empty states, manual reopen, ticket grouping and the full roster/add-teammate flow for sizing.
2. **Product and Engineering:** confirm the milestone split, Voice missed-call behavior, unread-state implementation, ticket lifecycle/overlap and the bell events. No delivery date was agreed.
3. **Product with Akash:** confirm AI opt-in and what to show if it is unavailable. Design the personal prioritization concept separately so core Following does not depend on that decision.

[Interaction prototype](https://followers-attention-preview.shivamkumar.chatgpt.site) (sample data, not shipped behavior) · [Followers tracker](https://app.clickup.com/t/86d4au2e5)
