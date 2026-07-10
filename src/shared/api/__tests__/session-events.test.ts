import { SESSION_EXPIRED, sessionEvents, emitSessionExpired } from '../session-events'

describe('session events', () => {
  it('emits SESSION_EXPIRED event', () => {
    const listener = vi.fn()
    sessionEvents.addEventListener(SESSION_EXPIRED, listener)

    emitSessionExpired()

    expect(listener).toHaveBeenCalledOnce()
    sessionEvents.removeEventListener(SESSION_EXPIRED, listener)
  })
})
