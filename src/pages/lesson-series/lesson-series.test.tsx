import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider } from '@tanstack/react-query'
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
import type { LessonSeriesResponse } from '@/shared/api'
import { queryKeys } from '@/shared/api'
import { toUser } from '@/entities/user'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import {
  lessonSeriesResponse,
  pageResponse,
  userResponse,
  UUID,
  workspaceSummaryResponse,
} from '@/test/fixtures'
import { testQueryClient } from '@/test/query-client'
import { LessonSeriesPage } from './index'

const THIRD_ID = '22222222-2222-4222-8222-222222222222'

function renderPage({
  series = [lessonSeriesResponse()],
  path = '/schedule/series',
}: {
  series?: LessonSeriesResponse[]
  path?: string
} = {}) {
  const backend = { series, failing: false }
  server.use(
    http.get('*/api/v1/workspaces', () => dataResponse(pageResponse([workspaceSummaryResponse()]))),
    http.get('*/api/v1/lessons/series', () =>
      backend.failing ? new HttpResponse(null, { status: 500 }) : dataResponse(backend.series),
    ),
  )

  const rootRoute = createRootRoute({ component: Outlet })
  const scheduleRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/schedule',
    component: () => <div>schedule stub</div>,
  })
  const seriesRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/schedule/series',
    validateSearch: z.object({ series: z.uuid().optional() }),
    component: SeriesRouteComponent,
  })
  function SeriesRouteComponent() {
    return <LessonSeriesPage seriesId={seriesRoute.useSearch().series} />
  }
  const router = createRouter({
    routeTree: rootRoute.addChildren([scheduleRoute, seriesRoute]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  const queryClient = testQueryClient()
  // The route guard has loaded the session before any page renders.
  queryClient.setQueryData(queryKeys.session, toUser(userResponse({ timezone: 'Europe/Warsaw' })))
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { backend, router, queryClient }
}

const rows = () => screen.findAllByRole('listitem')

let scrolledTo: Element[]

beforeEach(() => {
  scrolledTo = []
  // jsdom does not scroll.
  Element.prototype.scrollIntoView = function scrollIntoView(this: Element) {
    scrolledTo.push(this)
  }
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-08-20T12:00:00Z'))
})

describe('LessonSeriesPage', () => {
  it('shows the rule, the next lesson and how many lessons are left', async () => {
    renderPage({
      series: [lessonSeriesResponse({ title: 'Past simple', workspaceId: UUID.workspace })],
    })

    const [row] = await rows()
    expect(within(row).getByText('Past simple')).toBeInTheDocument()
    expect(within(row).getByText('Math tutoring')).toBeInTheDocument()
    expect(
      within(row).getByText('Tuesday and Thursday, 6:00 PM, until December 29'),
    ).toBeInTheDocument()
    // 16:00Z is 18:00 in Warsaw (CEST).
    expect(row).toHaveTextContent(/Next lesson\s*Tue, Sep 1, 6:00\sPM/)
    expect(within(row).getByText('35 lessons left')).toBeInTheDocument()
    expect(within(row).queryByText('Europe/Warsaw')).not.toBeInTheDocument()
  })

  it('names a series after its workspace, or generically', async () => {
    renderPage({
      series: [
        lessonSeriesResponse({ workspaceId: UUID.workspace }),
        lessonSeriesResponse({ id: UUID.otherSeries, nextLessonStart: '2026-09-02T16:00:00Z' }),
      ],
    })

    const [first, second] = await rows()
    expect(within(first).getAllByText('Math tutoring')).toHaveLength(1)
    expect(within(second).getByText('Lesson series')).toBeInTheDocument()
  })

  it('tells the time in the zone of the series and names a zone that is not the tutor’s', async () => {
    renderPage({ series: [lessonSeriesResponse({ timezone: 'America/New_York' })] })

    const [row] = await rows()
    expect(within(row).getByText('America/New_York')).toBeInTheDocument()
    expect(row).toHaveTextContent(/Tue, Sep 1, 12:00\sPM/)
  })

  it('sorts by the next lesson and puts the finished ones apart, the latest first', async () => {
    const finished = { nextLessonStart: null, remainingLessons: 0 }
    renderPage({
      series: [
        lessonSeriesResponse({
          ...finished,
          title: 'Long over',
          endDate: '2025-06-26',
          startedLessons: 1,
        }),
        lessonSeriesResponse({
          id: UUID.otherSeries,
          title: 'Later',
          nextLessonStart: '2026-09-03T16:00:00Z',
        }),
        lessonSeriesResponse({
          ...finished,
          id: THIRD_ID,
          title: 'Just over',
          endDate: '2026-06-30',
          startedLessons: 41,
        }),
        lessonSeriesResponse({ id: UUID.lesson, title: 'Sooner' }),
      ],
    })

    const section = (await screen.findByRole('heading', { name: 'Finished' }))
      .parentElement as HTMLElement
    const titles = (await rows()).map((row) => row.querySelector('[title]')?.textContent)
    expect(titles).toEqual(['Sooner', 'Later', 'Just over', 'Long over'])
    const [justOver, longOver] = within(section).getAllByRole('listitem')
    expect(within(justOver).getByText('41 lessons took place')).toBeInTheDocument()
    expect(within(longOver).getByText('1 lesson took place')).toBeInTheDocument()
    expect(justOver).not.toHaveTextContent('Next lesson')
    expect(justOver).not.toHaveTextContent('left')
    expect(within(section).queryByRole('button', { name: /^Edit/ })).not.toBeInTheDocument()
    expect(within(justOver).getByRole('button', { name: 'Delete: Just over' })).toBeInTheDocument()
  })

  it('has no heading for finished series when there are none', async () => {
    renderPage()

    await rows()
    expect(screen.queryByRole('heading', { name: 'Finished' })).not.toBeInTheDocument()
  })

  it('leads back to the schedule', async () => {
    const { router } = renderPage()

    await userEvent.click(await screen.findByRole('link', { name: 'Schedule' }))

    expect(router.state.location.pathname).toBe('/schedule')
  })

  it('explains an empty list and leads to the schedule', async () => {
    const { router } = renderPage({ series: [] })

    expect(await screen.findByText('No series yet')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Open the schedule' }))

    expect(router.state.location.pathname).toBe('/schedule')
  })

  it('offers a retry when the list does not load', async () => {
    const { backend } = renderPage()
    backend.failing = true

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the series')
    backend.failing = false
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await rows()).toHaveLength(1)
  })

  it('keeps an open form when a refresh of the list fails', async () => {
    const { backend, queryClient } = renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Edit: Lesson series' }))
    await userEvent.type(await screen.findByLabelText('Title'), 'Past simple')

    backend.failing = true
    await queryClient.refetchQueries({ queryKey: ['lessons'] })

    expect(screen.getByLabelText('Title')).toHaveValue('Past simple')
  })

  it('points at the series from the link for a moment', async () => {
    renderPage({
      series: [
        lessonSeriesResponse({ title: 'Sooner' }),
        lessonSeriesResponse({
          id: UUID.otherSeries,
          title: 'Later',
          nextLessonStart: '2026-09-03T16:00:00Z',
        }),
      ],
      path: `/schedule/series?series=${UUID.otherSeries}`,
    })

    const [sooner, later] = await rows()
    expect(scrolledTo).toEqual([later])
    expect(later).toHaveClass('bg-primary/10')
    expect(sooner).not.toHaveClass('bg-primary/10')
    await waitFor(() => expect(later).not.toHaveClass('bg-primary/10'))
  })

  it('ignores a series it does not know', async () => {
    renderPage({ path: `/schedule/series?series=${UUID.otherSeries}` })

    const [row] = await rows()
    expect(scrolledTo).toEqual([])
    expect(row).not.toHaveClass('bg-primary/10')
  })

  it('drops a deleted series from the list', async () => {
    const { backend } = renderPage({ series: [lessonSeriesResponse({ title: 'Past simple' })] })
    server.use(
      http.delete('*/api/v1/lessons/series/:seriesId', () => {
        backend.series = []
        return new HttpResponse(null, { status: 204 })
      }),
    )
    await userEvent.click(await screen.findByRole('button', { name: 'Delete: Past simple' }))

    await userEvent.click(await screen.findByRole('button', { name: 'Delete series' }))

    expect(await screen.findByText('No series yet')).toBeInTheDocument()
  })
})
