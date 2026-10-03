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
