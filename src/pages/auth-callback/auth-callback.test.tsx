import { render, screen } from '@testing-library/react'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import { AuthCallbackPage } from '@/pages/auth-callback'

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

  const router = createRouter({
    routeTree: rootRoute.addChildren([callbackRoute, homeRoute, loginRoute]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })

  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

describe('AuthCallbackPage', () => {
  it('resolves the session and forwards to the app on success', async () => {
    server.use(
      http.get('/api/users/me', () =>
        HttpResponse.json({
          id: '1',
          email: 'tutor@example.com',
          fullName: 'Test Tutor',
          role: 'TUTOR',
          isActive: true,
        }),
      ),
    )

    renderCallback('/auth/callback')
    expect(await screen.findByText('HOME')).toBeInTheDocument()
  })

  it('sends the user to /login when the backend reports an OAuth error', async () => {
    renderCallback('/auth/callback?error=oauth_failed')
    expect(await screen.findByText('LOGIN')).toBeInTheDocument()
  })

  it('sends the user to /login when the session cannot be resolved', async () => {
    server.use(
      http.get('/api/users/me', () => new HttpResponse(null, { status: 401 })),
      http.post('/api/auth/refresh', () => new HttpResponse(null, { status: 401 })),
    )

    renderCallback('/auth/callback')
    expect(await screen.findByText('LOGIN')).toBeInTheDocument()
  })
})
