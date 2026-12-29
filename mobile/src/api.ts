import type { DayPatch, LoggedDay, ProofKind, PublicUser } from '@shared/day'
import type { WorkLinks } from '@shared/work'
import { API_URL } from './config'

export interface Session {
  me: PublicUser
  partner: PublicUser
}

export class ApiError extends Error {
  constructor(public status: number) {
    super(`Request failed with status ${status}`)
  }
}

let onSignedOut = () => {}
/** Called when a request fails because the session is no longer valid. */
export function setSignedOutHandler(handler: () => void) {
  onSignedOut = handler
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(API_URL + path, { credentials: 'include', ...init })
  if (!response.ok) {
    if (response.status === 401 && path !== '/api/login') onSignedOut()
    throw new ApiError(response.status)
  }
  return response
}

const send = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

/** Every work request answers with both people's links. */
async function workLinks(path: string, init?: RequestInit): Promise<WorkLinks> {
  const response = await request(path, init)
  return ((await response.json()) as { links: WorkLinks }).links
}

export const api = {
  async users(): Promise<PublicUser[]> {
    const response = await request('/api/users')
    return ((await response.json()) as { users: PublicUser[] }).users
  },
  async session(): Promise<Session> {
    return (await request('/api/session')).json()
  },
  async login(userId: string, password: string) {
    await request('/api/login', send('POST', { userId, password }))
  },
  async logout() {
    await request('/api/logout', { method: 'POST' })
  },
  async days(userId: string, from: string, to: string): Promise<LoggedDay[]> {
    const response = await request(`/api/days?user=${userId}&from=${from}&to=${to}`)
    return ((await response.json()) as { days: LoggedDay[] }).days
  },
  async saveDay(date: string, patch: DayPatch) {
    await request(`/api/days/${date}`, send('PATCH', patch))
  },
  /** Leaves or takes back your cheer on your partner's day. */
  async cheer(date: string, cheered: boolean) {
    await request(`/api/days/${date}/cheer`, { method: cheered ? 'PUT' : 'DELETE' })
  },
  async registerPush(token: string, language: string, timeZone: string) {
    await request('/api/push', send('PUT', { token, language, timeZone }))
  },
  async removePush(token: string) {
    await request('/api/push', send('DELETE', { token }))
  },
  work: () => workLinks('/api/work'),
  syncWork: () => workLinks('/api/work/sync', { method: 'POST' }),
  linkWork: (key: string) => workLinks('/api/work/link', send('PUT', { key })),
  unlinkWork: () => workLinks('/api/work/link', { method: 'DELETE' }),
  /** `version` changes when a screenshot is replaced, so the phone does not show the old one. */
  proofUrl(userId: string, date: string, kind: ProofKind, version = 0): string {
    return `${API_URL}/api/proofs/${date}/${kind}?user=${userId}&v=${version}`
  },
  async uploadProof(date: string, kind: ProofKind, image: Blob, mime: string) {
    await request(`/api/proofs/${date}/${kind}`, {
      method: 'PUT',
      headers: { 'Content-Type': mime },
      body: image,
    })
  },
  async removeProof(date: string, kind: ProofKind) {
    await request(`/api/proofs/${date}/${kind}`, { method: 'DELETE' })
  },
}
