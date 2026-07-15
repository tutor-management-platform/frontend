import { render, screen, waitFor, within } from '@testing-library/react'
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
import { z } from 'zod'
import { server } from '@/test/mocks/server'
import { WorkspacesPage } from './index'

const summaries = [
  { id: 'w1', name: 'Math tutoring', description: 'Algebra & geometry', status: 'ACTIVE' },
  { id: 'w2', name: 'Physics', description: null, status: 'ARCHIVED' },
]

function renderWorkspaces() {
  const requests: { status: string | null }[] = []
  const created: unknown[] = []

  server.use(
    http.get('*/api/workspaces', ({ request }) => {
      const status = new URL(request.url).searchParams.get('status')
      requests.push({ status })
      const items = status ? summaries.filter((s) => s.status === status) : summaries
      return HttpResponse.json({
        content: items,
        page: 0,
        size: 20,
        totalElements: items.length,
        totalPages: 1,
      })
    }),
    http.post('*/api/workspaces', async ({ request }) => {
      const body = await request.json()
      created.push(body)
      summaries.push({
        id: 'w3',
        name: (body as { name: string }).name,
        description: null,
        status: 'ACTIVE',
      })
      return HttpResponse.json(
        {
          id: 'w3',
          tutorId: 't1',
          name: (body as { name: string }).name,
          status: 'ACTIVE',
          createdAt: '2026-07-14T10:00:00Z',
          updatedAt: '2026-07-14T10:00:00Z',
        },
        { status: 201 },
      )
    }),
  )

  const rootRoute = createRootRoute({ component: Outlet })
  const workspacesRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/workspaces',
    validateSearch: z.object({ status: z.enum(['ACTIVE', 'ARCHIVED']).optional() }),
    component: WorkspacesRouteComponent,
  })
  function WorkspacesRouteComponent() {
    const { status } = workspacesRoute.useSearch()
    return <WorkspacesPage status={status} />
  }
  const detailRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/workspaces/$workspaceId',
    component: () => <div>detail stub</div>,
  })
  const routeTree = rootRoute.addChildren([workspacesRoute, detailRoute])
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ['/workspaces'] }),
  })
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )

  return { requests, created, router }
}

describe('WorkspacesPage', () => {
  beforeEach(() => {
    summaries.length = 2
  })

  it('renders workspace cards with status pills', async () => {
    renderWorkspaces()
    expect(await screen.findByText('Math tutoring')).toBeInTheDocument()
    const mathCard = screen.getByRole('link', { name: 'Math tutoring' })
    const physicsCard = screen.getByRole('link', { name: 'Physics' })
    expect(within(mathCard).getByText('Active')).toBeInTheDocument()
    expect(within(physicsCard).getByText('Archived')).toBeInTheDocument()
    expect(within(physicsCard).getByText('No description yet')).toBeInTheDocument()
  })

  it('filter toggle updates the URL and refetches with ?status=', async () => {
    const user = userEvent.setup()
    const { requests, router } = renderWorkspaces()
    await screen.findByText('Math tutoring')

    await user.click(screen.getByRole('button', { name: 'Archived' }))

    await waitFor(() =>
      expect(requests.some((request) => request.status === 'ARCHIVED')).toBe(true),
    )
    expect(router.state.location.search).toEqual({ status: 'ARCHIVED' })
    await waitFor(() => expect(screen.queryByText('Math tutoring')).not.toBeInTheDocument())
  })

  it('creates a workspace through the dialog and refreshes the list', async () => {
    const user = userEvent.setup()
    const { created } = renderWorkspaces()
    await screen.findByText('Math tutoring')

    await user.click(screen.getByRole('button', { name: 'New workspace' }))
    await user.type(await screen.findByLabelText('Name'), 'Chemistry')
    await user.click(screen.getByRole('button', { name: 'Create workspace' }))

    await waitFor(() => expect(created).toHaveLength(1))
    expect(created[0]).toMatchObject({ name: 'Chemistry' })
    expect(await screen.findByText('Chemistry')).toBeInTheDocument()
  })

  it('shows the empty state when there are no workspaces', async () => {
    summaries.length = 0
    renderWorkspaces()
    expect(await screen.findByText('No workspaces yet')).toBeInTheDocument()
  })
})
