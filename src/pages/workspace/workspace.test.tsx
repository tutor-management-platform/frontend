import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import { WorkspacePage } from './index'

const me = {
  id: 'u-1',
  email: 'ann@example.com',
  fullName: 'Ann Petrova',
  role: 'TUTOR',
  isActive: true,
}

function renderWorkspace() {
  server.use(http.get('*/api/users/me', () => HttpResponse.json(me)))

  const rootRoute = createRootRoute({ component: WorkspacePage })
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

describe('WorkspacePage', () => {
  it('renders all placeholder nav sections', async () => {
    renderWorkspace()
    for (const label of [
      'Overview',
      'Workspaces',
      'Students',
      'Homeworks',
      'Schedule',
      'Finances',
    ]) {
      expect(await screen.findByRole('button', { name: label })).toBeInTheDocument()
    }
  })

  it('renders the welcome placeholder', async () => {
    renderWorkspace()
    expect(await screen.findByText('Welcome to Lumen')).toBeInTheDocument()
  })

  it('shows the current user (name + role) from /api/users/me', async () => {
    renderWorkspace()
    expect(await screen.findByText('Ann Petrova')).toBeInTheDocument()
    expect(screen.getByText('Tutor')).toBeInTheDocument()
  })

  it('marks a nav item active on click', async () => {
    const user = userEvent.setup()
    renderWorkspace()

    const students = await screen.findByRole('button', { name: 'Students' })
    await user.click(students)

    expect(students).toHaveAttribute('data-active')
    expect(screen.getByRole('button', { name: 'Overview' })).not.toHaveAttribute('data-active')
  })
})
