// Only the real Meet host counts — a lookalike domain or a path that merely
// mentions it must not borrow the Meet logo.
export function isGoogleMeetUrl(value: string): boolean {
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' && url.hostname === 'meet.google.com'
  } catch {
    return false
  }
}

export type MeetingDescription =
  | { kind: 'meet'; detail: string }
  | { kind: 'link'; label: string; detail: string }

export function describeMeetingUrl(value: string): MeetingDescription {
  const raw = value.trim()
  try {
    const url = new URL(raw)
    if (isGoogleMeetUrl(raw)) return { kind: 'meet', detail: url.pathname.replace(/^\//, '') }
    const path = url.pathname === '/' ? '' : url.pathname
    return { kind: 'link', label: url.hostname, detail: path + url.search }
  } catch {
    return { kind: 'link', label: raw, detail: '' }
  }
}
