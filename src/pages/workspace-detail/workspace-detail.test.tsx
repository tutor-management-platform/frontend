import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { http, HttpResponse } from 'msw'
import type { UpdateWorkspaceRequest, WorkspaceResponse } from '@/shared/api'
import { server } from '@/test/mocks/server'
import {
  UUID,
  lessonResponse,
  pageResponse,
  userResponse,
  workspaceMaterialResponse,
  workspaceMaterialsPageResponse,
  workspaceResponse,
} from '@/test/fixtures'
import {
  ensureWorkspace,
  WorkspaceDetailPage,
  WorkspaceDetailSkeleton,
  WorkspaceLoadError,
  WorkspaceNotFound,
} from './index'

// The API takes a number (or a decimal string) on the way in but always answers
// with a decimal string, so the fake backend normalises what it stores.
function toWirePrice(value: UpdateWorkspaceRequest['lessonPrice']): WorkspaceResponse['lessonPrice'] {
  return value == null ? null : String(value)
}

function renderDetail(
  initialPath = '/workspaces/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  overrides: Partial<WorkspaceResponse> = {},
  { serverError = false }: { serverError?: boolean } = {},
) {
  const state = { workspace: workspaceResponse(overrides) as WorkspaceResponse | null }
  const patches: unknown[] = []
  const actions: string[] = []

  server.use(
    http.get('*/api/workspaces/:id', ({ params }) => {
      if (serverError) return new HttpResponse(null, { status: 500 })
      return state.workspace && params.id === state.workspace.id
        ? HttpResponse.json(state.workspace)
        : new HttpResponse(null, { status: 404 })
    }),
    http.patch('*/api/workspaces/:id/archive', () => {
      actions.push('archive')
      if (state.workspace) state.workspace.status = 'ARCHIVED'
      return new HttpResponse(null, { status: 204 })
    }),
    http.patch('*/api/workspaces/:id/activate', () => {
      actions.push('activate')
      if (state.workspace) state.workspace.status = 'ACTIVE'
      return new HttpResponse(null, { status: 204 })
    }),
    http.patch('*/api/workspaces/:id', async ({ request }) => {
      const body = (await request.json()) as UpdateWorkspaceRequest
      patches.push(body)
      if (state.workspace) {
        Object.assign(state.workspace, body, { lessonPrice: toWirePrice(body.lessonPrice) })
      }
      return HttpResponse.json(state.workspace)
    }),
    http.get('*/api/users/me', () => HttpResponse.json(userResponse())),
    http.get('*/api/workspaces', () => HttpResponse.json(pageResponse([]))),
    http.get('*/api/homeworks', () => HttpResponse.json(pageResponse([]))),
    http.get('*/api/workspaces/:id/materials', () =>
      HttpResponse.json(workspaceMaterialsPageResponse([workspaceMaterialResponse()])),
    ),
  )

  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
    component: Outlet,
  })
  const listRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/workspaces',
    component: () => <div>list stub</div>,
  })
  const detailRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/workspaces/$workspaceId',
    // Exercise the real loader so the route and its test share one code path.
    loader: ({ context, params }) =>
      ensureWorkspace(context.queryClient, (params as { workspaceId: string }).workspaceId),
    pendingComponent: WorkspaceDetailSkeleton,
    notFoundComponent: WorkspaceNotFound,
    errorComponent: WorkspaceLoadError,
    component: DetailRoute,
  })
  function DetailRoute() {
    const { workspaceId } = detailRoute.useParams()
    return <WorkspaceDetailPage workspaceId={workspaceId} />
  }
  const routeTree = rootRoute.addChildren([listRoute, detailRoute])
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  })

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )

  return { state, patches, actions }
}

describe('WorkspaceDetailPage', () => {
  it('renders name, status, formatted price and dates', async () => {
    renderDetail()
    expect(await screen.findByText('Math tutoring')).toBeInTheDocument()
    expect(screen.getByText('Active')).toBeInTheDocument()
    expect(screen.getByText('€25.50')).toBeInTheDocument()
    expect(screen.getByText('Jul 1, 2026')).toBeInTheDocument()
    expect(screen.getByText('Jul 2, 2026')).toBeInTheDocument()
  })

  it('edits the workspace and shows the updated data', async () => {
    const user = userEvent.setup()
    const { patches } = renderDetail()
    await screen.findByText('Math tutoring')

    await user.click(screen.getByRole('button', { name: 'Edit' }))
    const nameInput = await screen.findByLabelText('Name')
    await user.clear(nameInput)
    await user.type(nameInput, 'Math advanced')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(patches).toHaveLength(1))
    expect(patches[0]).toMatchObject({ name: 'Math advanced' })
    expect(await screen.findByText('Math advanced')).toBeInTheDocument()
  })

  it('archives after confirmation, then offers activate', async () => {
    const user = userEvent.setup()
    const { actions } = renderDetail()
    await screen.findByText('Math tutoring')

    await user.click(screen.getByRole('button', { name: 'Archive' }))
    await user.click(await screen.findByRole('button', { name: 'Archive workspace' }))

    await waitFor(() => expect(actions).toEqual(['archive']))
    expect(await screen.findByText('Archived')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Activate' })).toBeInTheDocument()
  })

  it('schedules a lesson in this workspace from the page', async () => {
    const user = userEvent.setup()
    const lessons: unknown[] = []
    server.use(
      http.post('*/api/lessons', async ({ request }) => {
        lessons.push(await request.json())
        return HttpResponse.json(lessonResponse({ workspaceId: UUID.workspace }), { status: 201 })
      }),
    )
    renderDetail()

    await user.click(await screen.findByRole('button', { name: 'Schedule lesson' }))
    const dialog = await screen.findByRole('dialog', { name: 'New lesson' })
    await user.click(within(dialog).getByRole('button', { name: 'Create lesson' }))

    await waitFor(() => expect(lessons).toMatchObject([{ workspaceId: UUID.workspace }]))
  })

  it('offers no lesson scheduling in an archived workspace', async () => {
    renderDetail(undefined, { status: 'ARCHIVED' })

    expect(await screen.findByText('Math tutoring')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Schedule lesson' })).toBeNull()
  })

  it('opens on the overview tab and keeps the other panels closed', async () => {
    renderDetail()
    await screen.findByText('Math tutoring')

    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('€25.50')).toBeInTheDocument()
    expect(screen.queryByText('Present perfect')).not.toBeInTheDocument()
  })

  it('shows the workspace materials on the materials tab', async () => {
    const user = userEvent.setup()
    renderDetail()
    await screen.findByText('Math tutoring')

    await user.click(screen.getByRole('tab', { name: 'Materials' }))

    expect(await screen.findByText('Present perfect')).toBeInTheDocument()
    expect(screen.getByText('1 material attached')).toBeInTheDocument()
    expect(screen.queryByText('€25.50')).not.toBeInTheDocument()
  })

  it('keeps homework on its own tab', async () => {
    const user = userEvent.setup()
    renderDetail()
    await screen.findByText('Math tutoring')

    await user.click(screen.getByRole('tab', { name: 'Homework' }))

    expect(await screen.findByText('No homework yet')).toBeInTheDocument()
  })

  it('shows the not-found page for an unknown id', async () => {
    renderDetail('/workspaces/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')
    expect(await screen.findByText('Workspace not found')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /back to workspaces/i })).toBeInTheDocument()
  })

  it('shows the error state (not the not-found page) on a server error', async () => {
    renderDetail(undefined, {}, { serverError: true })
    expect(await screen.findByText('Could not load workspaces.')).toBeInTheDocument()
    expect(screen.queryByText('Workspace not found')).not.toBeInTheDocument()
  })

  it('preserves a currency that is not in the offered list when another field is edited', async () => {
    const user = userEvent.setup()
    const { patches } = renderDetail(undefined, { currency: 'CAD' })
    await screen.findByText('Math tutoring')

    await user.click(screen.getByRole('button', { name: 'Edit' }))
    const nameInput = await screen.findByLabelText('Name')
    await user.clear(nameInput)
    await user.type(nameInput, 'Renamed')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(patches).toHaveLength(1))
    expect(patches[0]).toMatchObject({ currency: 'CAD' })
  })
})
