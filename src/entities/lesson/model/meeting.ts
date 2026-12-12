import type { MeetingPlatform } from '@/shared/api'

export const MEETING_PLATFORMS = [
  'GOOGLE_MEET',
  'ZOOM',
] as const satisfies readonly MeetingPlatform[]

// Only the real hosts count — a lookalike domain or a path that merely
// mentions one must not borrow its logo.
export function meetingPlatformOf(value: string): MeetingPlatform | undefined {
  let url: URL
  try {
    url = new URL(value.trim())
  } catch {
    return undefined
  }
  if (url.protocol !== 'https:') return undefined
  if (url.hostname === 'meet.google.com') return 'GOOGLE_MEET'
  if (url.hostname === 'zoom.us' || url.hostname.endsWith('.zoom.us')) return 'ZOOM'
  return undefined
}

export type MeetingDescription =
  | { kind: 'platform'; platform: MeetingPlatform; detail: string }
  | { kind: 'link'; label: string; detail: string }

// A platform link is named by its meeting code (the last path segment); the
// query — a Zoom passcode, a Meet authuser — stays out of the label.
export function describeMeetingUrl(value: string): MeetingDescription {
  const raw = value.trim()
  try {
    const url = new URL(raw)
    const platform = meetingPlatformOf(raw)
    if (platform) {
      return {
        kind: 'platform',
        platform,
        detail: url.pathname.split('/').filter(Boolean).pop() ?? '',
      }
    }
    const path = url.pathname === '/' ? '' : url.pathname
    return { kind: 'link', label: url.hostname, detail: path + url.search }
  } catch {
    return { kind: 'link', label: raw, detail: '' }
  }
}
