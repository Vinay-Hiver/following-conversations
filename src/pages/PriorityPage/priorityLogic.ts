import type { PriorityConversation } from './priorityData'

export type PriorityMatch = {
  signalLabel: string
  reason: string
  quote: string
  messageTime: string
}

type RuleCluster = {
  id: string
  signalLabel: string
  promptHints: RegExp
  messageSignals: { pattern: RegExp; explanation: string }[]
}

const CLUSTERS: RuleCluster[] = [
  {
    id: 'manager',
    signalLabel: 'Escalation request',
    promptHints: /\b(manager|supervisor|escalat|lead|boss|vp|director|head of|higher up)\b/i,
    messageSignals: [
      {
        pattern: /\b(speak (to|with) (a |your )?(manager|supervisor|lead)|manager|supervisor|vp|escalat)/i,
        explanation: 'The customer explicitly asked to speak with a manager or supervisor',
      },
    ],
  },
  {
    id: 'churn',
    signalLabel: 'Churn risk',
    promptHints: /\b(switch|switching|provider|competitor|alternative|cancel|churn|leave|leaving|zendesk|freshdesk|renew)/i,
    messageSignals: [
      {
        pattern: /\b(switching providers|switch providers|compare zendesk|zendesk|freshdesk|alternatives|cancel)/i,
        explanation: 'The customer mentioned comparing competitors and potentially switching providers',
      },
    ],
  },
  {
    id: 'billing',
    signalLabel: 'Billing / refund',
    promptHints: /\b(refund|billing|charge|charged|double|duplicate|invoice|payment|credit|money)\b/i,
    messageSignals: [
      {
        pattern: /\b(charged twice|duplicate|refund|invoice #\d+|unused seats)/i,
        explanation: 'The customer raised an active refund or duplicate-charge billing issue',
      },
    ],
  },
  {
    id: 'urgent',
    signalLabel: 'Urgent / blocking',
    promptHints: /\b(urgent|asap|blocking|blocked|blocker|launch|today|deadline|immediately|critical|right away)\b/i,
    messageSignals: [
      {
        pattern: /\b(urgently|blocking|right away|today|before friday)\b/i,
        explanation: 'The customer flagged a time-sensitive deadline or launch blocker',
      },
    ],
  },
  {
    id: 'security',
    signalLabel: 'SSO / security',
    promptHints: /\b(sso|okta|security|compliance|audit|single sign-on|auth)\b/i,
    messageSignals: [
      {
        pattern: /\b(sso|okta|single sign-on|security compliance|audit)\b/i,
        explanation: 'The conversation involves SSO or security compliance setup',
      },
    ],
  },
]

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'to', 'of', 'in', 'on', 'for', 'or', 'and', 'when', 'where',
  'if', 'is', 'are', 'be', 'someone', 'customer', 'customers', 'convo', 'convos',
  'conversation', 'conversations', 'message', 'messages', 'prioritize', 'prioritise',
  'prioritized', 'prioritised', 'asks', 'ask', 'want', 'wants', 'needs', 'need',
  'about', 'with', 'that', 'this', 'they', 'their', 're', 'considering', 'says',
])

function extractSentence(body: string, pattern: RegExp): string {
  const clean = body.replace(/\n+/g, ' ').trim()
  const sentences = clean.split(/(?<=[.!?])\s+/)
  const hit = sentences.find((s) => pattern.test(s)) ?? clean
  return hit.length > 130 ? `${hit.slice(0, 127).trim()}…` : hit
}

/**
 * Evaluates whether a followed conversation matches the user's natural-language prioritization instruction.
 * Returns null when the instruction is blank or does not match.
 */
export function evaluatePriority(instruction: string, conv: PriorityConversation): PriorityMatch | null {
  const prompt = instruction.trim()
  if (!prompt) return null

  const customerMessages = [...conv.messages].filter((m) => m.from === 'customer').reverse()
  if (customerMessages.length === 0) return null

  // 1. Semantic intent clusters matching both the user's prompt and customer messages.
  for (const cluster of CLUSTERS) {
    if (!cluster.promptHints.test(prompt)) continue
    for (const msg of customerMessages) {
      for (const sig of cluster.messageSignals) {
        if (sig.pattern.test(msg.body) || sig.pattern.test(conv.subject)) {
          return {
            signalLabel: cluster.signalLabel,
            reason: `${sig.explanation}, matching your instruction.`,
            quote: extractSentence(msg.body, sig.pattern),
            messageTime: msg.time,
          }
        }
      }
    }
  }

  // 2. Fallback: direct keyword overlap for custom instructions typed by the user.
  const keywords = prompt
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))

  if (keywords.length === 0) return null

  for (const msg of customerMessages) {
    const haystack = `${conv.subject} ${msg.body}`.toLowerCase()
    const matchedWords = keywords.filter((w) => haystack.includes(w))
    if (matchedWords.length > 0) {
      const rx = new RegExp(matchedWords.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i')
      return {
        signalLabel: 'Rule match',
        reason: `Customer message mentions "${matchedWords.slice(0, 3).join('", "')}", which matches your instruction.`,
        quote: extractSentence(msg.body, rx),
        messageTime: msg.time,
      }
    }
  }

  return null
}
