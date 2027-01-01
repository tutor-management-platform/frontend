import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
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
import type {
  UpdateWorkspaceRequest,
  WorkspaceDeletionResponse,
  WorkspaceMaterialResponse,
  WorkspaceResponse,
} from '@/shared/api'
import { queryKeys } from '@/shared/api'
import { dataResponse } from '@/test/mocks/responses'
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
  workspaceDetailSearchSchema,
} from './index'
import { testQueryClient } from '@/test/query-client'

// The API takes a number (or a decimal string) on the way in but always answers
// with a decimal string, so the fake backend normalises what it stores.
function toWirePrice(
  value: UpdateWorkspaceRequest['lessonPrice'],
): WorkspaceResponse['lessonPrice'] {
  return value == null ? null : String(value)
}

function renderDetail(
  initialPath = '/workspaces/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  overrides: Partial<WorkspaceResponse> = {},
  {
    serverError = false,
    materials = [workspaceMaterialResponse()],
    blockingLessons = 0,
  }: {
    serverError?: boolean
    materials?: WorkspaceMaterialResponse[]
    blockingLessons?: number
  } = {},
) {
  const state = { workspace: workspaceResponse(overrides) as WorkspaceResponse | null }
  const patches: unknown[] = []
  const actions: string[] = []

  server.use(
    http.get('*/api/v1/workspaces/:id', ({ params }) => {
      if (serverError) return new HttpResponse(null, { status: 500 })
      return state.workspace && params.id === state.workspace.id
        ? dataResponse(state.workspace)
        : new HttpResponse(null, { status: 404 })
    }),
    http.get('*/api/v1/workspaces/:id/upcoming-lessons', () => dataResponse({ count: 2 })),
    http.get('*/api/v1/workspaces/:id/deletion', () =>
      dataResponse({
        blockingLessons,
        upcomingLessons: 2,
        homeworks: 0,
        submissions: 0,
      } satisfies WorkspaceDeletionResponse),
    ),
    http.delete('*/api/v1/workspaces/:id', () => {
      actions.push('delete')
      state.workspace = null
      return new HttpResponse(null, { status: 204 })
    }),
    http.get('*/api/v1/workspaces/:id/students', () => dataResponse([])),
    http.patch('*/api/v1/workspaces/:id/archive', () => {
      actions.push('archive')
      if (state.workspace) state.workspace.status = 'ARCHIVED'
      return new HttpResponse(null, { status: 204 })
    }),
    http.patch('*/api/v1/workspaces/:id/activate', () => {
      actions.push('activate')
      if (state.workspace) state.workspace.status = 'ACTIVE'
      return new HttpResponse(null, { status: 204 })
    }),
    http.patch('*/api/v1/workspaces/:id', async ({ request }) => {
      const body = (await request.json()) as UpdateWorkspaceRequest
      patches.push(body)
      if (state.workspace) {
        Object.assign(state.workspace, body, { lessonPrice: toWirePrice(body.lessonPrice) })
      }
      return dataResponse(state.workspace)
    }),
    http.get('*/api/v1/users/me', () => dataResponse(userResponse())),
    http.get('*/api/v1/workspaces', () => dataResponse(pageResponse([]))),
    http.get('*/api/v1/homeworks', () => dataResponse(pageResponse([]))),
    http.get('*/api/v1/workspaces/:id/materials', () =>
      dataResponse(workspaceMaterialsPageResponse(materials)),
    ),
  )

  const queryClient = testQueryClient()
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
    validateSearch: workspaceDetailSearchSchema,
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
    return <WorkspaceDetailPage workspaceId={workspaceId} search={detailRoute.useSearch()} />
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

  return { state, patches, actions, queryClient, router }
}

describe('WorkspaceDetailPage', () => {
  it('opens on the overview, and the Materials and Homework tabs swap the panel', async () => {
    const user = userEvent.setup()
    renderDetail()

    expect(await screen.findByText('Math tutoring')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Active')).toBeInTheDocument()
    expect(screen.getByText('€25.50')).toBeInTheDocument()
    expect(screen.getByText('Jul 1, 2026')).toBeInTheDocument()
    expect(screen.getByText('Jul 2, 2026')).toBeInTheDocument()
    expect(screen.queryByText('Present perfect')).not.toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Materials' }))
    expect(await screen.findByText('Present perfect')).toBeInTheDocument()
    expect(screen.getByText('1 material attached')).toBeInTheDocument()
    expect(screen.queryByText('€25.50')).not.toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Homework' }))
    expect(await screen.findByText('No homework yet')).toBeInTheDocument()
  })

  it('renames the workspace, keeps a currency outside the offered list, and shows the new name', async () => {
    const user = userEvent.setup()
    const { patches } = renderDetail(undefined, { currency: 'CAD' })
    await screen.findByText('Math tutoring')

    await user.click(screen.getByRole('button', { name: 'Edit' }))
    const nameInput = await screen.findByLabelText('Name')
    await user.clear(nameInput)
    await user.type(nameInput, 'Math advanced')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(patches).toHaveLength(1))
    expect(patches[0]).toMatchObject({ name: 'Math advanced', currency: 'CAD' })
    expect(await screen.findByText('Math advanced')).toBeInTheDocument()
  })

  it('archives after confirmation, then offers activate', async () => {
    const user = userEvent.setup()
    const { actions } = renderDetail()
    await screen.findByText('Math tutoring')

    await user.click(screen.getByRole('button', { name: 'Archive' }))
    expect(await screen.findByText(/^2 upcoming lessons will be deleted/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Archive workspace' }))

    await waitFor(() => expect(actions).toEqual(['archive']))
    expect(await screen.findByText('Archived')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Activate' })).toBeInTheDocument()
  })

  it('opens the list after the workspace is deleted, and the old page is not found', async () => {
    const user = userEvent.setup()
    const { actions, queryClient, router } = renderDetail()
    await user.click(await screen.findByRole('button', { name: 'Delete workspace' }))
    await screen.findByText('2 upcoming lessons')

    await user.click(screen.getByRole('button', { name: 'Delete workspace' }))

    expect(await screen.findByText('list stub')).toBeInTheDocument()
    expect(actions).toEqual(['delete'])
    await waitFor(() =>
      expect(
        queryClient
          .getQueryCache()
          .findAll({ queryKey: queryKeys.workspaces.detail(UUID.workspace) }),
      ).toEqual([]),
    )
    router.history.back()
    expect(await screen.findByText('Workspace not found')).toBeInTheDocument()
  })

  it('leads from a workspace that cannot be deleted to its archive', async () => {
    const user = userEvent.setup()
    const { actions } = renderDetail(undefined, {}, { blockingLessons: 3 })
    await user.click(await screen.findByRole('button', { name: 'Delete workspace' }))

    await user.click(await screen.findByRole('button', { name: 'Archive instead' }))

    const archive = await screen.findByRole('alertdialog', { name: 'Archive this workspace?' })
    expect(await within(archive).findByText(/^2 upcoming lessons/)).toBeInTheDocument()
    await user.click(within(archive).getByRole('button', { name: 'Archive workspace' }))
    expect(await screen.findByText('Archived')).toBeInTheDocument()
    expect(actions).toEqual(['archive'])
  })

  it('schedules a lesson in this workspace from the page', async () => {
    const user = userEvent.setup()
    const lessons: unknown[] = []
    server.use(
      http.post('*/api/v1/lessons', async ({ request }) => {
        lessons.push(await request.json())
        return dataResponse(lessonResponse({ workspaceId: UUID.workspace }), { status: 201 })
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

  it.each([
    ['Students', 'No students yet', 'Add student'],
    ['Materials', 'No materials in this workspace', 'Attach material'],
    ['Homework', 'No homework yet', 'Assign homework'],
  ])('offers to add to %s only while the workspace is active', async (tab, empty, action) => {
    const user = userEvent.setup()
    renderDetail(undefined, {}, { materials: [] })
    await user.click(await screen.findByRole('tab', { name: tab }))
    await screen.findByText(empty)
    expect(screen.getAllByRole('button', { name: action })).toHaveLength(2)
    cleanup()

    renderDetail(undefined, { status: 'ARCHIVED' }, { materials: [] })
    await user.click(await screen.findByRole('tab', { name: tab }))
    await screen.findByText(empty)
    expect(screen.queryByRole('button', { name: action })).not.toBeInTheDocument()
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
})
