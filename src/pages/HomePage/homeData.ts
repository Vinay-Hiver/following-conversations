import type { ConversationCardSla, ConversationCardTag, ConversationChannel } from '../../components/ConversationCard'
import type { CustomFieldValue } from '../../patterns/RightPanel'

/**
 * THE DATA OF THE HOME PAGE. Change this file to change the prototype; the page itself (HomePage.tsx) does not need to change.
 *
 * - `inboxes`: which channels show in the sidebar, in order. Delete an inbox to remove the channel. A channel is one of
 *   chat, whatsapp, sms, slack, email, voice.
 * - Each inbox has `conversations`. Every conversation has a customer `name`, a `date` for its card and its `messages`, oldest first.
 *   The card's second line always shows the latest message (a message you sent shows with the reply arrow).
 * - `customFields`: the fields in the "Custom fields" section of the right panel. A `kind` is text, number or date.
 *   Keep a date as "YYYY-MM-DD". Leave `value` out for an empty field.
 */

/** One message in a conversation. */
export type HomeMessage = {
  from: 'customer' | 'agent'
  text: string
  /** The time shown on the message, for example "Nov 12, 10:05 AM". */
  time: string
  /** WhatsApp only, on an agent message: sent, delivered or read (ticks). */
  status?: 'sent' | 'delivered' | 'read'
  /** Slack only: the reactions on the message, for example { '👍': 2 }. */
  reactions?: Record<string, number>
}

/** The status of a conversation, as the Status field shows it. */
export type HomeStatus = 'open' | 'pending' | 'closed'

export type HomeConversation = {
  /** Unique across the whole page, for example "sms-1". */
  id: string
  /** The customer's name, on the card and the conversation. */
  name: string
  /** The date or time on the card, for example "Nov 12" or "09:20 AM". */
  date: string
  /** Oldest first. Voice conversations have no messages. */
  messages: HomeMessage[]
  /** The status it starts in. Open when left out. */
  status?: HomeStatus
  /** Who it is assigned to: `alex` (the signed-in user, shows in Mine) or `none` (shows in Unassigned). Leave out for a teammate. */
  assignee?: 'alex' | 'none'
  /** Starts unread: a blue dot and a bolder card until it is opened. */
  unread?: boolean
  /** SLA pills on the card, for example [{ kind: 'frt', status: 'overdue' }]. */
  sla?: ConversationCardSla[]
  /** Tags on the card, for example [{ label: 'High', color: 'red' }]. */
  tags?: ConversationCardTag[]
  /** How many more tags there are than shown ("+2"). */
  moreCount?: number
  /** Email only: the subject of the email conversation. */
  subject?: string
  /** Email only: the customer's address. */
  email?: string
  /** Slack only: the Slack channel the conversation is in, without the "#". */
  slackChannel?: string
  /** Voice only: whether the call was incoming or outgoing. */
  call?: 'incoming' | 'outgoing'
  /** Voice only: what the conversation shows (recording length, summary and transcript). */
  voice?: HomeVoiceCall
}

/** The details of a call, shown in the Voice conversation. */
export type HomeVoiceCall = {
  phone: string
  /** When the call happened, for example "Mar 11, 04:15 PM". */
  time: string
  /** Length of the recording, in seconds. */
  duration: number
  summary: string
  transcript: { from: 'agent' | 'customer'; time: string; text: string }[]
}

export type HomeInbox = {
  /** Unique id of the inbox. Needed when a channel has more than one inbox, for example "email-01" and "email-02". */
  id?: string
  channel: ConversationChannel
  /** The name in the sidebar, for example "Website Chat". */
  label: string
  conversations: HomeConversation[]
}

export type HomeData = {
  inboxes: HomeInbox[]
  customFields: CustomFieldValue[]
}

/** The sample emails that show in Following, prioritized, once a prioritization is saved. */
export const PRIORITY_SAMPLE_IDS = ['email-pri-0', 'email-pri-1', 'email-pri-2', 'chat-pri-0', 'whatsapp-pri-0']

const customer = (text: string, time: string): HomeMessage => ({ from: 'customer', text, time })
const agent = (text: string, time: string, status?: HomeMessage['status']): HomeMessage => ({ from: 'agent', text, time, status })
const frt: ConversationCardSla[] = [{ kind: 'frt', status: 'overdue' }]
const high: ConversationCardTag[] = [{ label: 'High', color: 'red' }, { label: 'Billing', color: 'lightBlue' }]
const low: ConversationCardTag[] = [{ label: 'Low', color: 'green' }]

/** The example data the page shows. Email inboxes are this prototype's own; the other channels use the sample conversations from the activity-notes prototype (one inbox per channel). */
export const homeData: HomeData = {
  inboxes: [
    {
      id: 'chat', channel: 'chat', label: 'Website Chat',
      conversations: [
        { id: 'chat-unassigned-0', name: 'Priya Nair', date: 'Jul 23', assignee: 'none', messages: [customer('The chat widget is not loading on mobile', 'Jul 23, 10:01 AM'), agent('Sure, happy to help with that!', 'Jul 23, 10:02 AM')] },
        { id: 'chat-unassigned-1', name: 'summer-wave-360', date: 'Jul 22', assignee: 'none', messages: [customer('Is the pro plan available monthly?', 'Jul 22, 10:02 AM'), agent('Sure, happy to help with that!', 'Jul 22, 10:03 AM')] },
        { id: 'chat-mine-0', name: 'Sofia Reyes', date: 'Jul 21', assignee: 'alex', messages: [customer('Can we get a demo for our team next week?', 'Jul 21, 10:01 AM'), agent('Sure, happy to help with that!', 'Jul 21, 10:02 AM')] },
        { id: 'chat-mine-1', name: 'misty-night-872', date: 'Jul 20', assignee: 'alex', messages: [customer('How do I reset my password?', 'Jul 20, 10:02 AM'), agent('Sure, happy to help with that!', 'Jul 20, 10:03 AM')] },
        { id: 'chat-pri-0', name: 'bold-river-204', date: 'Jul 24', unread: true, messages: [customer('I have asked three times now. Can I speak to a manager please?', 'Jul 24, 09:15 AM')] },
      ],
    },
    {
      id: 'slack', channel: 'slack', label: 'Slack',
      conversations: [
        { id: 'slack-unassigned-0', name: 'Grace Okafor', date: 'Jul 19', assignee: 'none', slackChannel: 'support', messages: [customer('Our SSO login is failing for new users', 'Jul 19, 10:01 AM'), agent('Sure, happy to help with that!', 'Jul 19, 10:02 AM')] },
        { id: 'slack-unassigned-1', name: 'Tom Becker', date: 'Jul 23', assignee: 'none', slackChannel: 'support', messages: [customer('Can someone help us set up the Salesforce sync?', 'Jul 23, 10:02 AM'), agent('Sure, happy to help with that!', 'Jul 23, 10:03 AM')] },
        { id: 'slack-mine-0', name: 'Hana Sato', date: 'Jul 22', assignee: 'alex', slackChannel: 'support', messages: [customer('We need two more seats added to our workspace', 'Jul 22, 10:01 AM'), agent('Sure, happy to help with that!', 'Jul 22, 10:02 AM')] },
        { id: 'slack-mine-1', name: 'Liam Walsh', date: 'Jul 21', assignee: 'alex', slackChannel: 'support', messages: [customer('Webhooks stopped firing since this morning', 'Jul 21, 10:02 AM'), agent('Sure, happy to help with that!', 'Jul 21, 10:03 AM')] },
      ],
    },
    {
      id: 'whatsapp', channel: 'whatsapp', label: 'WhatsApp',
      conversations: [
        { id: 'whatsapp-unassigned-0', name: 'Ava Patel', date: 'Jul 20', assignee: 'none', messages: [customer('Hi, I cannot log in to the app', 'Jul 20, 10:01 AM'), agent('Sure, happy to help with that!', 'Jul 20, 10:02 AM', 'read')] },
        { id: 'whatsapp-unassigned-1', name: 'Noah Khan', date: 'Jul 19', assignee: 'none', messages: [customer('My payment failed but money was deducted', 'Jul 19, 10:02 AM'), agent('Sure, happy to help with that!', 'Jul 19, 10:03 AM', 'read')] },
        { id: 'whatsapp-mine-0', name: 'Arlene McCoy', date: 'Jul 23', assignee: 'alex', messages: [customer('How do I change my delivery address?', 'Jul 23, 10:01 AM'), agent('Sure, happy to help with that!', 'Jul 23, 10:02 AM', 'read')] },
        { id: 'whatsapp-mine-1', name: 'Guy Hawkins', date: 'Jul 22', assignee: 'alex', messages: [customer('Is there a warranty on this product?', 'Jul 22, 10:02 AM'), agent('Sure, happy to help with that!', 'Jul 22, 10:03 AM', 'read')] },
        { id: 'whatsapp-pri-0', name: 'Meera Joshi', date: 'Jul 24', unread: true, messages: [customer('This is the second refund request. Please get your manager to call me.', 'Jul 24, 09:40 AM')] },
      ],
    },
    {
      id: 'sms', channel: 'sms', label: 'SMS',
      conversations: [
        { id: 'sms-unassigned-0', name: 'Courtney Henry', date: 'Jul 21', assignee: 'none', messages: [customer('Need help resetting my account PIN', 'Jul 21, 10:01 AM'), agent('Sure, happy to help with that!', 'Jul 21, 10:02 AM')] },
        { id: 'sms-unassigned-1', name: 'Darlene Robertson', date: 'Jul 20', assignee: 'none', messages: [customer('Please call me back about my ticket', 'Jul 20, 10:02 AM'), agent('Sure, happy to help with that!', 'Jul 20, 10:03 AM')] },
        { id: 'sms-mine-0', name: 'Eleanor Pena', date: 'Jul 19', assignee: 'alex', messages: [customer('STOP sending promo messages', 'Jul 19, 10:01 AM'), agent('Sure, happy to help with that!', 'Jul 19, 10:02 AM')] },
        { id: 'sms-mine-1', name: 'Floyd Miles', date: 'Jul 23', assignee: 'alex', messages: [customer('Is the store open on Sunday?', 'Jul 23, 10:02 AM'), agent('Sure, happy to help with that!', 'Jul 23, 10:03 AM')] },
      ],
    },
    {
      id: 'email01', channel: 'email', label: 'Email',
      conversations: [
        // Mine: assigned to you (Alex).
        { id: 'email-15', name: 'Erin Hannon', date: 'Nov 13', assignee: 'alex', unread: true, subject: 'Invoice address is wrong', email: 'erin.hannon@example.com', messages: [customer('Hi,\n\nOur latest invoice still shows our old office address. Could you update it to 1725 Slough Avenue and resend?\n\nThanks,\nErin', 'Nov 13, 09:10 AM')] },
        { id: 'email-16', name: 'Darryl Philbin', date: 'Nov 13', assignee: 'alex', subject: 'Bulk import failed halfway', email: 'darryl.philbin@example.com', messages: [customer('Hello,\n\nI imported 2,000 contacts from a CSV and it stopped at 1,140 with no error. Can you tell me what went wrong?\n\nDarryl', 'Nov 13, 08:30 AM')] },
        { id: 'email-17', name: 'Holly Flax', date: 'Nov 12', assignee: 'alex', status: 'pending', subject: 'SSO setup for our team', email: 'holly.flax@example.com', messages: [customer('Hi there,\n\nWe would like to turn on single sign-on with Okta. What do you need from us?', 'Nov 12, 04:20 PM'), agent('Hi Holly,\n\nPlease send us your Okta metadata URL and we will set it up within a day.', 'Nov 12, 04:50 PM')] },
        // Sample emails shown in Following once a prioritization is saved (assigned to a teammate, so they stay out of Mine).
        { id: 'email-pri-0', name: 'Kelly Kapoor', date: 'Nov 14', unread: true, subject: 'Third time asking: I need a manager', email: 'kelly.kapoor@example.com', messages: [customer('Hi,\n\nThis is the third time I am writing about the missing export. Please have a manager call me today.\n\nKelly', 'Nov 14, 08:12 AM')] },
        { id: 'email-pri-1', name: 'Stanley Hudson', date: 'Nov 14', unread: true, subject: 'Cancel unless someone senior responds', email: 'stanley.hudson@example.com', messages: [customer('Hello,\n\nIf I do not hear from someone senior by tomorrow I will cancel our plan and look at other providers.\n\nStanley', 'Nov 14, 09:40 AM')] },
        { id: 'email-pri-2', name: 'Phyllis Vance', date: 'Nov 13', subject: 'Escalating the billing dispute', email: 'phyllis.vance@example.com', messages: [customer('Hi,\n\nCould you escalate my billing dispute to your manager? Nobody has replied since Monday.\n\nPhyllis', 'Nov 13, 04:05 PM')] },
        // Unassigned: nobody owns these yet.
        // The common email: Michael copied both inboxes, so it is in Inbox 01 (email-1) and Inbox 02 (email-14). Following one copy does not follow the other.
        { id: 'email-1', name: 'Michael Scott', date: 'Nov 13', assignee: 'none', subject: 'Charged twice for my renewal', email: 'michael.scott@example.com', messages: [customer('Hi Support,\n\nI was charged twice for my annual renewal. Could you check invoice #4821 and refund the duplicate?\n\nThanks,\nMichael', 'Nov 12, 09:20 AM'), agent('Hello Michael,\n\nThanks for flagging this. I have started a refund for the second charge. You will get a confirmation email shortly.', 'Nov 12, 09:45 AM'), customer('Thank you. How long will the refund take to show up?', 'Nov 12, 10:02 AM')] },
        { id: 'email-18', name: 'Jan Levinson', date: 'Nov 13', assignee: 'none', unread: true, tags: high, subject: 'Refund for unused seats', email: 'jan.levinson@example.com', messages: [customer('Hello,\n\nWe reduced our team from 40 to 25 seats last month. Please refund the 15 unused seats for this billing period.\n\nJan', 'Nov 13, 10:05 AM')] },
        { id: 'email-19', name: 'Roy Anderson', date: 'Nov 13', assignee: 'none', unread: true, subject: 'Mobile app keeps logging me out', email: 'roy.anderson@example.com', messages: [customer('Hi,\n\nThe mobile app logs me out every few minutes since yesterday. I am on Android 15.\n\nRoy', 'Nov 13, 07:45 AM')] },
        { id: 'email-20', name: 'Nellie Bertram', date: 'Nov 12', assignee: 'none', subject: 'Do you offer a nonprofit discount?', email: 'nellie.bertram@example.com', messages: [customer('Good morning,\n\nWe are a registered nonprofit. Do you offer any discount on the Pro plan?\n\nNellie', 'Nov 12, 11:30 AM')] },
      ],
    },
    {
      id: 'voice', channel: 'voice', label: 'Voice',
      conversations: [
        { id: 'voice-unassigned-0', name: 'Priya Nair', date: 'Mar 11', assignee: 'none', call: 'incoming', messages: [], voice: {
          phone: '+1 (555) 018-7731', time: 'Mar 11, 04:15 PM', duration: 54,
          summary: 'Priya wanted to upgrade her team from the Pro plan to Enterprise and asked about pricing for 40 seats. She would like a demo of the SLA and reporting features before deciding, and asked for someone from sales to call her back this week.',
          transcript: [
            { from: 'agent', time: '0:02', text: 'Thanks for calling Acme support, this is Perry. How can I help?' },
            { from: 'customer', time: '0:07', text: 'Hi Perry, we are on the Pro plan and want to move to Enterprise. What would 40 seats cost?' },
            { from: 'agent', time: '0:19', text: 'I can get you a quote. Would a demo of SLA and reporting help you decide?' },
            { from: 'customer', time: '0:31', text: 'Yes please, and could someone from sales call me back this week?' },
            { from: 'agent', time: '0:42', text: 'Of course. I will pass that on today.' },
          ] } },
        { id: 'voice-mine-0', name: '+91 98765 43210', date: 'Mar 12', assignee: 'alex', call: 'incoming', messages: [], voice: {
          phone: '+91 98765 43210', time: 'Mar 12, 10:05 AM', duration: 38,
          summary: 'The caller could not log in to the mobile app after a password reset and asked for a callback once the reset email arrives.',
          transcript: [
            { from: 'agent', time: '0:03', text: 'Acme support, how can I help?' },
            { from: 'customer', time: '0:08', text: 'I reset my password but the app still will not let me in.' },
            { from: 'agent', time: '0:20', text: 'Let me resend the reset email and check your account.' },
            { from: 'customer', time: '0:31', text: 'Please call me back when it arrives.' },
          ] } },
        { id: 'voice-mine-1', name: 'Dakota Wilder', date: 'Mar 12', assignee: 'alex', call: 'incoming', messages: [], voice: {
          phone: '+1 (555) 014-2290', time: 'Mar 12, 02:40 PM', duration: 71,
          summary: 'Dakota asked to cancel a duplicate invoice and wants confirmation by email. They mentioned they may switch providers if it is charged again.',
          transcript: [
            { from: 'agent', time: '0:02', text: 'Thanks for calling Acme support, this is Perry.' },
            { from: 'customer', time: '0:06', text: 'Hi, I was invoiced twice this month and need the second one cancelled.' },
            { from: 'agent', time: '0:25', text: 'I can see it. I will cancel the duplicate and email you a confirmation.' },
            { from: 'customer', time: '0:48', text: 'Thanks. If it happens again we will have to look at other providers.' },
          ] } },
      ],
    },
  ],
  customFields: [
    { id: 'mrr', label: 'MRR', kind: 'number', value: '1200' },
    { id: 'plan', label: 'Plan', kind: 'text', value: 'Enterprise' },
    { id: 'date', label: 'Date', kind: 'date' },
  ],
}
