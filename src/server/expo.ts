import { z } from 'zod'

export const PUSH_URL = 'https://exp.host/--/api/v2/push/send'
const TIMEOUT_MS = 10_000

export interface PushMessage {
  /** The phone's push token. */
  to: string
  body: string
}

const replySchema = z.object({
  data: z
    .array(z.object({ details: z.object({ error: z.string().optional() }).optional() }))
    .default([]),
})

/** Sends each message, and returns the tokens of phones that no longer have the app. */
export async function sendPush(messages: PushMessage[]): Promise<string[]> {
  const response = await fetch(PUSH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(
      messages.map((message) => ({
        ...message,
        channelId: 'partner',
        sound: 'default',
        priority: 'high',
      })),
    ),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`Push service answered ${response.status}`)

  const { data } = replySchema.parse(await response.json())
  return messages
    .filter((_, index) => data[index]?.details?.error === 'DeviceNotRegistered')
    .map((message) => message.to)
}
