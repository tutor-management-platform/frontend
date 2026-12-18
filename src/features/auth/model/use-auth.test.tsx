import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { server } from '@/test/mocks/server'
import { userResponse } from '@/test/fixtures'
import { emitSessionExpired } from '@/shared/api'
import { pendingInvitation } from '@/shared/lib'
import { useAuth, useSessionExpiry } from '@/features/auth'

const navigateMock = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return { ...actual, useNavigate: () => navigateMock }
})

const user = userResponse({ fullName: 'Ann' })

const unauthMe = http.get('*/api/users/me', () => new HttpResponse(null, { status: 401 }))
const refreshFails = http.post('*/api/auth/refresh', () => new HttpResponse(null, { status: 401 }))

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return { queryClient, wrapper }
}

beforeEach(() => {
  navigateMock.mockClear()
  vi.spyOn(toast, 'error').mockImplementation(() => 'id')
})

describe('useAuth', () => {
  it('reflects an authenticated session from me()', async () => {
    server.use(http.get('*/api/users/me', () => HttpResponse.json(user)))
    const { wrapper } = setup()
    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => expect(result.current.isAuthenticated).toBe(true))
    expect(result.current.user?.email).toBe('ann@example.com')
  })

  it('is unauthenticated when me() is 401', async () => {
    server.use(unauthMe, refreshFails)
    const { wrapper } = setup()
    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.isAuthenticated).toBe(false)
    expect(result.current.user).toBeNull()
  })

  it('login → invalidates session, authenticates, and navigates to /', async () => {
    let loggedIn = false
    server.use(
      http.get('*/api/users/me', () =>
        loggedIn ? HttpResponse.json(user) : new HttpResponse(null, { status: 401 }),
      ),
      refreshFails,
      http.post('*/api/auth/login', () => {
        loggedIn = true
        return new HttpResponse(null, { status: 200 })
      }),
    )
    const { wrapper } = setup()
    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.isAuthenticated).toBe(false))

    result.current.login.mutate({ email: 'ann@example.com', password: 'pw' })

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith({ to: '/' }))
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true))
  })

  it('login goes back to a remembered invitation', async () => {
    server.use(
      http.get('*/api/users/me', () => HttpResponse.json(user)),
      http.post('*/api/auth/login', () => new HttpResponse(null, { status: 200 })),
    )
    pendingInvitation.remember('abc')
    const { wrapper } = setup()
    const { result } = renderHook(() => useAuth(), { wrapper })

    result.current.login.mutate({ email: 'ann@example.com', password: 'pw' })

    await waitFor(() =>
      expect(navigateMock).toHaveBeenCalledWith({
        to: '/invitations/$token',
        params: { token: 'abc' },
      }),
    )
    expect(pendingInvitation.take()).toBeNull()
  })

  it('register → navigates to /login, no auto-login', async () => {
    server.use(
      unauthMe,
      refreshFails,
      http.post('*/api/auth/register', () => new HttpResponse(null, { status: 201 })),
    )
    const { wrapper } = setup()
    const { result } = renderHook(() => useAuth(), { wrapper })

    result.current.register.mutate({
      email: 'ann@example.com',
      password: 'password123', // zRegisterRequest enforces min(8) client-side
      fullName: 'Ann',
      role: 'TUTOR',
    })

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith({ to: '/login' }))
    expect(result.current.isAuthenticated).toBe(false)
  })

  it('logout → clears cache and navigates to /login', async () => {
    let loggedIn = true
    server.use(
      http.get('*/api/users/me', () =>
        loggedIn ? HttpResponse.json(user) : new HttpResponse(null, { status: 401 }),
      ),
      refreshFails,
      http.post('*/api/auth/logout', () => {
        loggedIn = false
        return new HttpResponse(null, { status: 200 })
      }),
    )
    const { queryClient, wrapper } = setup()
    const clearSpy = vi.spyOn(queryClient, 'clear')
    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true))

    result.current.logout.mutate()

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith({ to: '/login' }))
    expect(clearSpy).toHaveBeenCalled()
  })

  it('mutation error → toast.error, no navigation', async () => {
    server.use(
      unauthMe,
      refreshFails,
      http.post('*/api/auth/login', () =>
        HttpResponse.json({ status: 401, message: 'Bad credentials' }, { status: 401 }),
      ),
    )
    const { wrapper } = setup()
    const { result } = renderHook(() => useAuth(), { wrapper })

    result.current.login.mutate({ email: 'ann@example.com', password: 'wrong' })

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Bad credentials'))
    expect(navigateMock).not.toHaveBeenCalled()
  })
})

describe('useSessionExpiry', () => {
  it('settles the session to unauthenticated and redirects on SESSION_EXPIRED', async () => {
    server.use(http.get('*/api/users/me', () => HttpResponse.json(user)))
    const { wrapper } = setup()
    const { result } = renderHook(
      () => {
        useSessionExpiry()
        return useAuth()
      },
      { wrapper },
    )
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true))

    emitSessionExpired()

    await waitFor(() => expect(result.current.isAuthenticated).toBe(false))
    expect(navigateMock).toHaveBeenCalledWith({ to: '/login' })
  })
})
