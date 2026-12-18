import { render, screen, waitFor } from '@testing-library/react'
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
import { routeTree } from '@/routeTree.gen'
import { server } from '@/test/mocks/server'
import { pageResponse, userResponse } from '@/test/fixtures'
import { LoginPage } from '@/pages/login'
import { RegisterPage } from '@/pages/register'

function renderWithRouter(path: string) {
  const rootRoute = createRootRoute({
    component: Outlet,
    notFoundComponent: () => (
      <div>
        <h1>404</h1>
      </div>
    ),
  })

  const loginRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/login',
    component: LoginPage,
  })

  const registerRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/register',
    component: RegisterPage,
  })

  const routeTree = rootRoute.addChildren([loginRoute, registerRoute])

  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
  })

  const queryClient = new QueryClient()

  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

describe('routing', () => {
  it('renders LoginPage at /login', async () => {
    renderWithRouter('/login')
    expect(await screen.findByText('Welcome back')).toBeInTheDocument()
  })

  it('renders RegisterPage at /register', async () => {
    renderWithRouter('/register')
    expect(await screen.findByText('Create your account')).toBeInTheDocument()
  })

  it('renders 404 for unknown paths', async () => {
    renderWithRouter('/some/unknown/path')
    expect(await screen.findByText('404')).toBeInTheDocument()
  })
})

function renderApp(role: 'TUTOR' | 'STUDENT') {
  server.use(
    http.get('*/api/users/me', () => HttpResponse.json(userResponse({ role }))),
    http.get('*/api/homeworks', () => HttpResponse.json(pageResponse([]))),
  )
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

describe('role landing', () => {
  it('starts a student at their homework', async () => {
    const router = renderApp('STUDENT')

    await waitFor(() => expect(router.state.location.pathname).toBe('/homeworks'))
  })

  it('keeps a tutor on the overview', async () => {
    const router = renderApp('TUTOR')

    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })
})
