import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import { toast } from 'sonner'
import { apiClient } from '../axios'
import { sessionEvents, SESSION_EXPIRED } from '../session-events'

vi.mock('sonner', () => ({
  toast: { error: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('apiClient', () => {
  it('has withCredentials enabled', () => {
    expect(apiClient.defaults.withCredentials).toBe(true)
  })

  it('sends requests and returns data', async () => {
    server.use(
      http.get('*/api/v1/test', () => {
        return HttpResponse.json({ ok: true })
      }),
    )

    const response = await apiClient.get('/api/v1/test')
    expect(response.data).toEqual({ ok: true })
  })

  it('retries on 401 after successful refresh', async () => {
    let callCount = 0

    server.use(
      http.get('*/api/v1/protected', () => {
        callCount++
        if (callCount === 1) {
          return new HttpResponse(null, { status: 401 })
        }
        return HttpResponse.json({ data: 'secret' })
      }),
      http.post('*/api/v1/auth/refresh', () => {
        return new HttpResponse(null, { status: 204 })
      }),
    )

    const response = await apiClient.get('/api/v1/protected')

    expect(response.data).toEqual({ data: 'secret' })
    expect(callCount).toBe(2)
  })

  it('queues concurrent 401s behind a single refresh call', async () => {
    let refreshCount = 0
    const callCounts: Record<string, number> = { a: 0, b: 0 }

    server.use(
      http.get('*/api/v1/resource-a', () => {
        callCounts.a++
        if (callCounts.a === 1) {
          return new HttpResponse(null, { status: 401 })
        }
        return HttpResponse.json({ id: 'a' })
      }),
      http.get('*/api/v1/resource-b', () => {
        callCounts.b++
        if (callCounts.b === 1) {
          return new HttpResponse(null, { status: 401 })
        }
        return HttpResponse.json({ id: 'b' })
      }),
      http.post('*/api/v1/auth/refresh', () => {
        refreshCount++
        return new HttpResponse(null, { status: 204 })
      }),
    )

    const [resA, resB] = await Promise.all([
      apiClient.get('/api/v1/resource-a'),
      apiClient.get('/api/v1/resource-b'),
    ])

    expect(resA.data).toEqual({ id: 'a' })
    expect(resB.data).toEqual({ id: 'b' })
    expect(refreshCount).toBe(1)
  })

  it('does not attempt refresh for login requests', async () => {
    let refreshCalled = false

    server.use(
      http.post('*/api/v1/auth/login', () => {
        return HttpResponse.json({ status: 401, message: 'Invalid credentials' }, { status: 401 })
      }),
      http.post('*/api/v1/auth/refresh', () => {
        refreshCalled = true
        return new HttpResponse(null, { status: 204 })
      }),
    )

    await expect(
      apiClient.post('/api/v1/auth/login', {
        email: 'test@test.com',
        password: 'wrong',
      }),
    ).rejects.toThrow()

    expect(refreshCalled).toBe(false)
    expect(toast.error).toHaveBeenCalledWith('Invalid credentials')
  })

  it.each(['/api/v1/auth/register', '/api/v1/auth/google/signup'])(
    'does not attempt refresh for %s',
    async (path) => {
      let refreshCalled = false
      server.use(
        http.post(`*${path}`, () => new HttpResponse(null, { status: 401 })),
        http.post('*/api/v1/auth/refresh', () => {
          refreshCalled = true
          return new HttpResponse(null, { status: 204 })
        }),
      )

      await expect(apiClient.post(path, {})).rejects.toThrow()

      expect(refreshCalled).toBe(false)
    },
  )

  it('toasts the backend message of a failed request', async () => {
    server.use(
      http.post('*/api/v1/test', () => {
        return HttpResponse.json(
          { status: 400, message: 'email: must not be blank' },
          { status: 400 },
        )
      }),
    )

    await expect(apiClient.post('/api/v1/test', {})).rejects.toThrow()

    expect(toast.error).toHaveBeenCalledWith('email: must not be blank')
  })

  it('ends the session once and toasts nothing when the refresh fails', async () => {
    const listener = vi.fn()
    sessionEvents.addEventListener(SESSION_EXPIRED, listener)

    server.use(
      http.get('*/api/v1/protected', () => {
        return new HttpResponse(null, { status: 401 })
      }),
      http.post('*/api/v1/auth/refresh', () => {
        return HttpResponse.json({ status: 401, message: 'Refresh token expired' }, { status: 401 })
      }),
    )

    await expect(apiClient.get('/api/v1/protected')).rejects.toThrow()

    expect(toast.error).not.toHaveBeenCalled()
    expect(listener).toHaveBeenCalledOnce()
    sessionEvents.removeEventListener(SESSION_EXPIRED, listener)
  })
})
