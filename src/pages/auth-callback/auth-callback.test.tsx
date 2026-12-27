import { render, screen } from '@testing-library/react'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { userResponse } from '@/test/fixtures'
import { AuthCallbackPage } from '@/pages/auth-callback'
import { pendingInvitation } from '@/shared/lib'
import { testQueryClient } from '@/test/query-client'

function renderCallback(path: string) {
  const rootRoute = createRootRoute({ component: Outlet })

  const callbackRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/auth/callback',
    validateSearch: (search: Record<string, unknown>): { error?: string } =>
      typeof search.error === 'string' ? { error: search.error } : {},
    component: AuthCallbackPage,
  })

  const homeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => <div>HOME</div>,
  })

  const loginRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/login',
    component: () => <div>LOGIN</div>,
  })

  const invitationRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/invitations/$token',
    component: () => <div>INVITATION {invitationRoute.useParams().token}</div>,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([callbackRoute, homeRoute, loginRoute, invitationRoute]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })

  const queryClient = testQueryClient()

  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

describe('AuthCallbackPage', () => {
  it('resolves the session and forwards to the app on success', async () => {
    server.use(
      http.get('/api/v1/users/me', () => dataResponse(userResponse({ email: 'tutor@example.com' }))),
    )

    renderCallback('/auth/callback')
    expect(await screen.findByText('HOME')).toBeInTheDocument()
  })

  it('goes back to a remembered invitation instead of the app', async () => {
    server.use(http.get('/api/v1/users/me', () => dataResponse(userResponse())))
    pendingInvitation.remember('abc')

    renderCallback('/auth/callback')

    expect(await screen.findByText('INVITATION abc')).toBeInTheDocument()
    expect(pendingInvitation.take()).toBeNull()
  })

  it('sends the user to /login when the backend reports an OAuth error', async () => {
    renderCallback('/auth/callback?error=oauth_failed')
    expect(await screen.findByText('LOGIN')).toBeInTheDocument()
  })

  it('sends the user to /login when the session cannot be resolved', async () => {
    server.use(
      http.get('/api/v1/users/me', () => new HttpResponse(null, { status: 401 })),
      http.post('/api/v1/auth/refresh', () => new HttpResponse(null, { status: 401 })),
    )

    renderCallback('/auth/callback')
    expect(await screen.findByText('LOGIN')).toBeInTheDocument()
  })
})
