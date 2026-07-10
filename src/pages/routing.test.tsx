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
    expect(await screen.findByText('Login to your account')).toBeInTheDocument()
  })

  it('renders RegisterPage at /register', async () => {
    renderWithRouter('/register')
    expect(await screen.findByText('Create an account')).toBeInTheDocument()
  })

  it('renders 404 for unknown paths', async () => {
    renderWithRouter('/some/unknown/path')
    expect(await screen.findByText('404')).toBeInTheDocument()
  })
})
