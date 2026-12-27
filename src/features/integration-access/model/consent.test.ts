import { http, HttpResponse } from 'msw'
import { SESSION_EXPIRED, sessionEvents } from '@/shared/api'
import { server } from '@/test/mocks/server'
import { integrationConnectUrl, startConsent } from './consent'
import { leaveFor } from './navigation'

vi.mock('./navigation', () => ({ leaveFor: vi.fn() }))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('integrationConnectUrl', () => {
  it('asks for every permission when none is chosen', () => {
    const url = new URL(integrationConnectUrl('GOOGLE'))

    expect(url.pathname).toBe('/api/v1/integrations/GOOGLE/connect')
    expect(url.searchParams.getAll('permission')).toEqual([])
  })

  it('asks for the chosen permissions', () => {
    const url = new URL(integrationConnectUrl('GOOGLE', ['MEET']))

    expect(url.searchParams.getAll('permission')).toEqual(['MEET'])
  })
})

describe('startConsent', () => {
  it('renews the session before leaving for the consent', async () => {
    const calls: string[] = []
    server.use(
      http.post('*/api/v1/auth/refresh', () => {
        calls.push('refresh')
        return new HttpResponse(null, { status: 204 })
      }),
    )
    vi.mocked(leaveFor).mockImplementation(() => {
      calls.push('leave')
    })

    void startConsent('GOOGLE', ['MEET'])

    await vi.waitFor(() => expect(calls).toEqual(['refresh', 'leave']))
    expect(vi.mocked(leaveFor).mock.calls[0]?.[0]).toContain(
      '/api/v1/integrations/GOOGLE/connect?permission=MEET',
    )
    window.dispatchEvent(new Event('pageshow'))
  })

  it('stays pending until the browser restores the page', async () => {
    server.use(http.post('*/api/v1/auth/refresh', () => new HttpResponse(null, { status: 204 })))
    let settled = false

    void startConsent('GOOGLE').then(() => {
      settled = true
    })

    await vi.waitFor(() => expect(leaveFor).toHaveBeenCalled())
    expect(settled).toBe(false)
    window.dispatchEvent(new Event('pageshow'))
    await vi.waitFor(() => expect(settled).toBe(true))
  })

  it('ends the session instead of leaving when it cannot be renewed', async () => {
    server.use(http.post('*/api/v1/auth/refresh', () => new HttpResponse(null, { status: 401 })))
    const expired = vi.fn()
    sessionEvents.addEventListener(SESSION_EXPIRED, expired)

    await startConsent('GOOGLE')

    expect(expired).toHaveBeenCalledOnce()
    expect(leaveFor).not.toHaveBeenCalled()
    sessionEvents.removeEventListener(SESSION_EXPIRED, expired)
  })
})
