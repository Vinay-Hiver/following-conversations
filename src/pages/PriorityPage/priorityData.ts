import type { AvatarColor } from '../../components/Avatar'
import type { HomeStatus } from '../HomePage/homeData'

export type PriorityMessage = {
  id: string
  from: 'customer' | 'agent'
  email: string
  avatarColor: AvatarColor
  time: string
  body: string
}

export type PriorityConversation = {
  id: string
  name: string
  email: string
  subject: string
  inbox: string
  date: string
  status: HomeStatus
  unread: boolean
  assignee: string
  coAssignee: string
  summary: string[]
  messages: PriorityMessage[]
}

export const EXAMPLE_PROMPTS = [
  'Prioritize when someone asks to speak to a manager',
  'Prioritize conversations where the customer is considering switching providers',
  'Prioritize urgent billing, refund, or double-charge issues',
  'Prioritize SSO, security, or launch blockers',
] as const

export const DEFAULT_PROMPT = EXAMPLE_PROMPTS[0]

export const initialPriorityConversations: PriorityConversation[] = [
  {
    id: 'prio-1',
    name: 'Jan Levinson',
    email: 'jan.levinson@example.com',
    subject: 'Refund for unused seats',
    inbox: 'Email',
    date: 'Nov 13',
    status: 'open',
    unread: true,
    assignee: 'adam',
    coAssignee: 'none',
    summary: [
      'Customer reduced team size from 40 to 25 seats last month and is awaiting a prorated refund.',
      'Requested escalation to a manager today after two unanswered follow-ups.',
    ],
    messages: [
      {
        id: 'p1-m1',
        from: 'customer',
        email: 'jan.levinson@example.com',
        avatarColor: 'purple',
        time: 'Nov 12, 10:05 AM',
        body: 'Hello,\n\nWe reduced our team from 40 to 25 seats last month. Please refund the 15 unused seats for this billing period.\n\nJan',
      },
      {
        id: 'p1-m2',
        from: 'agent',
        email: 'adam@acme.com',
        avatarColor: 'lightBlue',
        time: 'Nov 12, 02:15 PM',
        body: 'Hi Jan,\n\nThanks for reaching out. I have forwarded your seat-reduction request to our billing team to review the proration.',
      },
      {
        id: 'p1-m3',
        from: 'customer',
        email: 'jan.levinson@example.com',
        avatarColor: 'purple',
        time: 'Nov 13, 09:40 AM',
        body: 'Hi Adam,\n\nI have followed up twice on this already. Can I please speak to a manager today to get this refund approved?\n\nJan',
      },
    ],
  },
  {
    id: 'prio-2',
    name: 'Stanley Hudson',
    email: 'stanley.hudson@example.com',
    subject: 'Evaluating alternatives before Q1 renewal',
    inbox: 'Email',
    date: 'Nov 13',
    status: 'open',
    unread: true,
    assignee: 'amy',
    coAssignee: 'none',
    summary: [
      'Annual contract renews in 3 weeks and customer is hitting API export limits.',
      'Leadership asked them to evaluate Zendesk and Freshdesk if limits are not raised this week.',
    ],
    messages: [
      {
        id: 'p2-m1',
        from: 'customer',
        email: 'stanley.hudson@example.com',
        avatarColor: 'orange',
        time: 'Nov 13, 08:50 AM',
        body: 'Hi team,\n\nOur contract renews next month and our export jobs keep hitting the API rate limit. Leadership asked us to compare Zendesk and Freshdesk and consider switching providers unless this can be raised this week.\n\nStanley',
      },
    ],
  },
  {
    id: 'prio-3',
    name: 'Michael Scott',
    email: 'michael.scott@example.com',
    subject: 'Charged twice for my renewal',
    inbox: 'Email',
    date: 'Nov 13',
    status: 'open',
    unread: false,
    assignee: 'adam',
    coAssignee: 'alex',
    summary: [
      'Customer was billed twice on invoice #4821 for their annual renewal.',
      'Refund has been initiated; customer is asking for confirmation timeline before Friday for Finance.',
    ],
    messages: [
      {
        id: 'p3-m1',
        from: 'customer',
        email: 'michael.scott@example.com',
        avatarColor: 'violet',
        time: 'Nov 12, 09:20 AM',
        body: 'Hi Support,\n\nI was charged twice for my annual renewal. Could you check invoice #4821 and refund the duplicate?\n\nThanks,\nMichael',
      },
      {
        id: 'p3-m2',
        from: 'agent',
        email: 'adam@acme.com',
        avatarColor: 'lightBlue',
        time: 'Nov 12, 09:45 AM',
        body: 'Hello Michael,\n\nThanks for flagging this. I have started a refund for the second charge. You will get a confirmation email shortly.',
      },
      {
        id: 'p3-m3',
        from: 'customer',
        email: 'michael.scott@example.com',
        avatarColor: 'violet',
        time: 'Nov 13, 10:02 AM',
        body: 'Thank you. How long will the refund take to show up? Our finance team needs confirmation urgently before Friday.',
      },
    ],
  },
  {
    id: 'prio-4',
    name: 'Darryl Philbin',
    email: 'darryl.philbin@example.com',
    subject: 'Bulk import failed halfway',
    inbox: 'Email',
    date: 'Nov 13',
    status: 'open',
    unread: false,
    assignee: 'amy',
    coAssignee: 'none',
    summary: [
      'CSV import of 2,000 contacts stalled at 1,140 rows with no error message.',
      'Blocking customer onboarding launch; requested escalation to a supervisor or engineering lead.',
    ],
    messages: [
      {
        id: 'p4-m1',
        from: 'customer',
        email: 'darryl.philbin@example.com',
        avatarColor: 'green',
        time: 'Nov 13, 08:30 AM',
        body: 'Hello,\n\nI imported 2,000 contacts from a CSV and it stopped at 1,140 with no error. This is blocking our launch today — can a supervisor or manager take a look right away?\n\nDarryl',
      },
    ],
  },
  {
    id: 'prio-5',
    name: 'Erin Hannon',
    email: 'erin.hannon@example.com',
    subject: 'Invoice address is wrong',
    inbox: 'Email',
    date: 'Nov 13',
    status: 'open',
    unread: true,
    assignee: 'adam',
    coAssignee: 'none',
    summary: [
      'Latest invoice lists the customer’s previous office address.',
      'Requested updated PDF with 1725 Slough Avenue.',
    ],
    messages: [
      {
        id: 'p5-m1',
        from: 'customer',
        email: 'erin.hannon@example.com',
        avatarColor: 'red',
        time: 'Nov 13, 09:10 AM',
        body: 'Hi,\n\nOur latest invoice still shows our old office address. Could you update it to 1725 Slough Avenue and resend?\n\nThanks,\nErin',
      },
    ],
  },
  {
    id: 'prio-6',
    name: 'Holly Flax',
    email: 'holly.flax@example.com',
    subject: 'SSO setup for our team',
    inbox: 'Email',
    date: 'Nov 12',
    status: 'pending',
    unread: false,
    assignee: 'alex',
    coAssignee: 'none',
    summary: [
      'Customer requested Okta SSO activation for their workspace.',
      'Waiting on customer to share their Okta metadata URL.',
    ],
    messages: [
      {
        id: 'p6-m1',
        from: 'customer',
        email: 'holly.flax@example.com',
        avatarColor: 'yellow',
        time: 'Nov 12, 04:20 PM',
        body: 'Hi there,\n\nWe would like to turn on single sign-on with Okta for our security compliance audit. What do you need from us?',
      },
      {
        id: 'p6-m2',
        from: 'agent',
        email: 'alex@acme.com',
        avatarColor: 'lightBlue',
        time: 'Nov 12, 04:50 PM',
        body: 'Hi Holly,\n\nPlease send us your Okta metadata URL and we will set it up within a day.',
      },
    ],
  },
  {
    id: 'prio-7',
    name: 'Kelly Kapoor',
    email: 'kelly.kapoor@example.com',
    subject: 'Update weekly digest settings',
    inbox: 'Email',
    date: 'Nov 12',
    status: 'open',
    unread: false,
    assignee: 'adam',
    coAssignee: 'none',
    summary: [
      'Customer asked how to disable weekly digest emails for their workspace.',
    ],
    messages: [
      {
        id: 'p7-m1',
        from: 'customer',
        email: 'kelly.kapoor@example.com',
        avatarColor: 'grey',
        time: 'Nov 12, 11:30 AM',
        body: 'Good morning,\n\nCould you point me to where I can turn off weekly digest emails for our workspace?\n\nKelly',
      },
    ],
  },
]
