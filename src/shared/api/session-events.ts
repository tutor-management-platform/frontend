export const SESSION_EXPIRED = 'session-expired'
export const sessionEvents = new EventTarget()

export function emitSessionExpired() {
  sessionEvents.dispatchEvent(new Event(SESSION_EXPIRED))
}
