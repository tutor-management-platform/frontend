import { render, screen, within } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { http } from 'msw'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import {
  UUID,
  homeworkSummaryResponse,
  pageResponse,
  userResponse,
  workspaceSummaryResponse,
} from '@/test/fixtures'
import { testQueryClient } from '@/test/query-client'
import { HomeworksPanel } from './homeworks-panel'

const TITLE = 'Grammar exercises'

function renderPanel({
  role = 'TUTOR',
  workspaceId,
}: { role?: 'TUTOR' | 'STUDENT'; workspaceId?: string } = {}) {
  const requested: string[] = []
  server.use(
    http.get('*/api/v1/users/me', () => dataResponse(userResponse({ role }))),
    http.get('*/api/v1/workspaces', ({ request }) => {
      // The assign dialog asks for the active workspaces on its own.
      if (!new URL(request.url).searchParams.has('status')) requested.push(request.url)
      return dataResponse(pageResponse([workspaceSummaryResponse()]))
    }),
    http.get('*/api/v1/homeworks', () => dataResponse(pageResponse([homeworkSummaryResponse()]))),
    http.get('*/api/v1/homeworks/:id/submission', () => dataResponse(null)),
  )

  const rootRoute = createRootRoute({ component: Outlet })
  const homeworksRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/homeworks',
    component: () => (
      <HomeworksPanel
        workspaceId={workspaceId}
        page={0}
        onPageChange={() => {}}
        onStatusChange={() => {}}
      />
    ),
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([homeworksRoute]),
    history: createMemoryHistory({ initialEntries: ['/homeworks'] }),
  })

  render(
    <QueryClientProvider client={testQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { requested }
}

// jsdom applies no media queries, so the card list and the table both render:
// the card comes first in the DOM, the table row second.
async function rows() {
  const [card, row] = await screen.findAllByRole('link', { name: TITLE })
  return { card: card.closest('[data-slot="card"]') as HTMLElement, row: row.closest('tr')! }
}

describe('HomeworksPanel', () => {
  it.each(['TUTOR', 'STUDENT'] as const)(
    'names the workspace under the title of a row and a card for a %s, in one request',
    async (role) => {
      const { requested } = renderPanel({ role })

      const { card, row } = await rows()
      expect(await within(row).findByText('Math tutoring')).toBeInTheDocument()
      expect(within(card).getByText('Math tutoring')).toBeInTheDocument()
      expect(within(card).queryByText(/Exercises 1-5/)).not.toBeInTheDocument()
      expect(requested).toHaveLength(1)
    },
  )

  it('leaves out the workspace on the page of the workspace', async () => {
    const { requested } = renderPanel({ workspaceId: UUID.workspace })

    const { card, row } = await rows()
    expect(within(row).queryByText('Math tutoring')).not.toBeInTheDocument()
    expect(within(card).queryByText('Math tutoring')).not.toBeInTheDocument()
    expect(requested).toHaveLength(0)
  })

  it('links a row to the page of its homework', async () => {
    renderPanel()

    const [, row] = await screen.findAllByRole('link', { name: TITLE })
    expect(row).toHaveAttribute('href', `/homeworks/${UUID.homework}`)
  })

  it('shows a student their progress instead of the homework status', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-01T12:00:00Z'))
    renderPanel({ role: 'STUDENT' })

    expect(await screen.findAllByText('Overdue')).not.toHaveLength(0)
    expect(
      screen.queryByRole('group', { name: 'Filter homework by status' }),
    ).not.toBeInTheDocument()
  })
})
