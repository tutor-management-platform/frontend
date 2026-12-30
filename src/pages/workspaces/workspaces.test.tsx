import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import { http } from 'msw'
import { allWorkspacesQueryOptions } from '@/entities/workspace'
import { routeTree } from '@/routeTree.gen'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import {
  manyWorkspaces,
  requestedPage,
  UUID,
  workspaceResponse,
  workspaceSummaryResponse,
} from '@/test/fixtures'
import { queryWrapper, testQueryClient } from '@/test/query-client'

const TWO_WORKSPACES = [
  workspaceSummaryResponse(),
  workspaceSummaryResponse({
    id: UUID.otherWorkspace,
    name: 'Physics',
    description: null,
    status: 'ARCHIVED',
  }),
]

function renderWorkspaces({ workspaces = TWO_WORKSPACES, path = '/workspaces' } = {}) {
  let stored = workspaces
  const requests: { status: string | null }[] = []
  const created: unknown[] = []

  server.use(
    http.get('*/api/v1/workspaces', ({ request }) => {
      const status = new URL(request.url).searchParams.get('status')
      requests.push({ status })
      const items = status ? stored.filter((s) => s.status === status) : stored
      return dataResponse(requestedPage(items, request))
    }),
    http.post('*/api/v1/workspaces', async ({ request }) => {
      const body = await request.json()
      created.push(body)
      const { name } = body as { name: string }
      // Newest first, as the backend sorts them.
      stored = [
        workspaceSummaryResponse({ id: UUID.newWorkspace, name, description: null }),
        ...stored,
      ]
      return dataResponse(
        workspaceResponse({
          id: UUID.newWorkspace,
          name,
          description: null,
          lessonPrice: null,
          currency: null,
          createdAt: '2026-07-14T10:00:00Z',
          updatedAt: '2026-07-14T10:00:00Z',
        }),
        { status: 201 },
      )
    }),
  )

  const queryClient = testQueryClient()
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  const Wrapper = queryWrapper(queryClient)
  render(
    <Wrapper>
      <RouterProvider router={router} />
    </Wrapper>,
  )

  return { requests, created, router, queryClient }
}

async function createWorkspace(name: string) {
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'New workspace' }))
  await user.type(await screen.findByLabelText('Name'), name)
  await user.click(screen.getByRole('button', { name: 'Create workspace' }))
}

describe('WorkspacesPage', () => {
  it('renders workspace cards with status pills', async () => {
    renderWorkspaces()
    expect(await screen.findByText('Math tutoring')).toBeInTheDocument()
    const mathCard = screen.getByRole('link', { name: 'Math tutoring' })
    const physicsCard = screen.getByRole('link', { name: 'Physics' })
    expect(within(mathCard).getByText('Active')).toBeInTheDocument()
    expect(within(physicsCard).getByText('Archived')).toBeInTheDocument()
    expect(within(physicsCard).getByText('No description yet')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument()
  })

  it('filter toggle updates the URL and refetches with ?status=', async () => {
    const user = userEvent.setup()
    const { requests, router } = renderWorkspaces()
    await screen.findByText('Math tutoring')

    await user.click(screen.getByRole('button', { name: 'Archived' }))

    await waitFor(() =>
      expect(requests.some((request) => request.status === 'ARCHIVED')).toBe(true),
    )
    expect(router.state.location.search).toEqual({ page: 0, status: 'ARCHIVED' })
    await waitFor(() => expect(screen.queryByText('Math tutoring')).not.toBeInTheDocument())
  })

  it('opens the second page, and a filter returns to the first one', async () => {
    const user = userEvent.setup()
    const { router } = renderWorkspaces({ workspaces: manyWorkspaces(45) })
    expect(await screen.findByText('Workspace 20')).toBeInTheDocument()
    expect(screen.queryByText('Workspace 21')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(await screen.findByText('Workspace 21')).toBeInTheDocument()
    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument()
    expect(router.state.location.search).toEqual({ page: 1 })

    await user.click(screen.getByRole('button', { name: 'Active' }))

    expect(await screen.findByText('Workspace 1')).toBeInTheDocument()
    expect(router.state.location.search).toEqual({ page: 0, status: 'ACTIVE' })
  })

  it('leads from a page after the last one to the last one', async () => {
    const { router } = renderWorkspaces({
      workspaces: manyWorkspaces(45),
      path: '/workspaces?page=9',
    })

    expect(await screen.findByText('Workspace 45')).toBeInTheDocument()
    expect(router.state.location.search).toEqual({ page: 2 })
  })

  it('creates a workspace and shows it on the first page and in the select fields', async () => {
    const { created, router, queryClient } = renderWorkspaces({
      workspaces: manyWorkspaces(45),
      path: '/workspaces?page=2',
    })
    const selectOptions = () =>
      queryClient.fetchQuery({ ...allWorkspacesQueryOptions(), staleTime: Infinity })
    expect(await selectOptions()).toHaveLength(45)
    await screen.findByText('Workspace 45')

    await createWorkspace('Chemistry')

    expect(await screen.findByText('Chemistry')).toBeInTheDocument()
    expect(created).toEqual([expect.objectContaining({ name: 'Chemistry' })])
    expect(router.state.location.search).toEqual({ page: 0 })
    expect((await selectOptions()).map(({ name }) => name)).toContain('Chemistry')
  })

  it('does not return to the list when the tutor left it before the answer', async () => {
    const user = userEvent.setup()
    const { router } = renderWorkspaces()
    let release = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    server.use(
      http.post('*/api/v1/workspaces', async () => {
        await gate
        return dataResponse(workspaceResponse({ id: UUID.newWorkspace }), { status: 201 })
      }),
    )
    await screen.findByText('Math tutoring')

    await createWorkspace('Chemistry')
    await user.keyboard('{Escape}')
    await user.click(await screen.findByRole('link', { name: 'Students' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/students'))
    release()

    expect(await screen.findByText('Workspace created')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/students')
  })

  it('shows the empty state when there are no workspaces', async () => {
    renderWorkspaces({ workspaces: [] })
    expect(await screen.findByText('No workspaces yet')).toBeInTheDocument()
  })
})
