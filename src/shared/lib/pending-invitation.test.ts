import { pendingInvitation } from './pending-invitation'

afterEach(() => {
  vi.unstubAllGlobals()
  pendingInvitation.forget()
})

describe('pendingInvitation', () => {
  it('remembers and takes a token once', () => {
    pendingInvitation.remember('abc')

    expect(pendingInvitation.take()).toBe('abc')
    expect(pendingInvitation.take()).toBeNull()
  })

  it('forgets a remembered token', () => {
    pendingInvitation.remember('abc')
    pendingInvitation.forget()

    expect(pendingInvitation.take()).toBeNull()
  })

  it('survives a storage that throws', () => {
    const blocked = () => {
      throw new Error('blocked')
    }
    vi.stubGlobal('sessionStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })

    expect(() => pendingInvitation.remember('abc')).not.toThrow()
    expect(pendingInvitation.take()).toBeNull()
  })
})
