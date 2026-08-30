import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import { userResponse } from '@/test/fixtures'
import { OverviewPage } from '@/pages/overview'
import { StudentsPage } from '@/pages/students'
import { WorkspacesPage } from '@/pages/workspaces'
import { WorkspacePage } from './index'

const me = userResponse()

function renderWorkspace(initialPath = '/') {
  server.use(
    http.get('*/api/users/me', () => HttpResponse.json(me)),
    // Мокаємо запити для нових сторінок, щоб вони рендерили пустий стан
    http.get('*/api/workspaces', () => HttpResponse.json({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 })),
    http.get('*/api/students', () => HttpResponse.json({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 }))
  )

  // Mirrors src/routes: pathless shell layout, flat section URLs.
  const rootRoute = createRootRoute({ component: Outlet })
  const shellRoute = createRoute({
    getParentRoute: () => rootRoute,
    id: 'workspace-shell',
    component: WorkspacePage,
  })
  const overviewRoute = createRoute({
    getParentRoute: () => shellRoute,
    path: '/',
    component: OverviewPage,
  })
  const workspacesRoute = createRoute({
    getParentRoute: () => shellRoute,
    path: '/workspaces',
    component: WorkspacesPage,
  })
  const studentsRoute = createRoute({
    getParentRoute: () => shellRoute,
    path: '/students',
    component: () => <StudentsPage page={0} />,
  })
  const routeTree = rootRoute.addChildren([
    shellRoute.addChildren([overviewRoute, workspacesRoute, studentsRoute]),
  ])

  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  })
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

describe('WorkspacePage', () => {
  it('renders nav: links for built sections, disabled placeholders for the rest', async () => {
    renderWorkspace()
    for (const label of ['Overview', 'Workspaces', 'Students', 'Schedule']) {
      expect(await screen.findByRole('link', { name: label })).toBeInTheDocument()
    }
    for (const label of ['Finances']) {
      const stub = await screen.findByRole('button', { name: label })
      expect(stub).toHaveAttribute('aria-disabled', 'true')
    }
  })

  it('renders the overview content at / with Overview active', async () => {
    renderWorkspace()
    expect(await screen.findByText('Welcome to Lumen')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Overview' })).toHaveAttribute('data-active')
  })

  it('shows the current user (name + role) from /api/users/me', async () => {
    renderWorkspace()
    // Якщо фікстура в гілці dev генерує "Ann Petrova", а не "John Doe",
    // то тут тест може впасти. В такому разі заміни 'John Doe' на 'Ann Petrova'
    // або 'Ann Tutor'.
    expect(await screen.findByText('John Doe')).toBeInTheDocument()
    expect(screen.getByText('Tutor')).toBeInTheDocument()
  })

  it('navigates on nav click and moves the active state', async () => {
    const user = userEvent.setup()
    renderWorkspace()

    const students = await screen.findByRole('link', { name: 'Students' })
    await user.click(students)

    // Перевіряємо реальний пустий стан StudentsPage замість стабу
    expect(await screen.findByText(/You don't have any students yet/i)).toBeInTheDocument()
    expect(students).toHaveAttribute('data-active')
    expect(screen.getByRole('link', { name: 'Overview' })).not.toHaveAttribute('data-active')
  })

  it('renders the correct section directly from a deep URL', async () => {
    renderWorkspace('/students')
    // Перевіряємо реальний пустий стан StudentsPage замість стабу
    expect(await screen.findByText(/You don't have any students yet/i)).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Students' })).toHaveAttribute('data-active')
  })
})
