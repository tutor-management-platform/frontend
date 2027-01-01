import { act, render, screen, waitFor, within } from '@testing-library/react'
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
import type { DashboardResponse, LessonParticipantResponse } from '@/shared/api'
import { queryKeys } from '@/shared/api'
import {
  dashboardHomeworkResponse,
  dashboardLessonResponse,
  dashboardResponse,
  lessonParticipantResponse,
  pageResponse,
  studentResponse,
  userResponse,
  UUID,
  workspaceSummaryResponse,
} from '@/test/fixtures'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { testQueryClient } from '@/test/query-client'
import { OverviewPage } from './index'

interface Answers {
  dashboard?: DashboardResponse
  /** How many times the dashboard fails before it answers. */
  failures?: number
  participants?: LessonParticipantResponse[]
  hasWorkspace?: boolean
  hasStudent?: boolean
}

function renderOverview({
  dashboard = dashboardResponse(),
  failures = 0,
  participants = [],
  hasWorkspace = true,
  hasStudent = true,
}: Answers = {}) {
  const requests: string[] = []
  const answers = { dashboard, failures }

  server.events.on('request:start', ({ request }) => {
    requests.push(new URL(request.url).pathname.replace('/api/v1', ''))
  })
  server.use(
    http.get('*/api/v1/users/me', () =>
      dataResponse(userResponse({ timezone: 'Europe/Warsaw', locale: 'en' })),
    ),
    http.get('*/api/v1/dashboard', () =>
      answers.failures-- > 0
        ? new HttpResponse(null, { status: 500 })
        : dataResponse(answers.dashboard),
    ),
    http.get('*/api/v1/lessons/:lessonId/attendance', () => dataResponse(participants)),
    http.get('*/api/v1/workspaces', () =>
      dataResponse(pageResponse(hasWorkspace ? [workspaceSummaryResponse()] : [])),
    ),
    http.get('*/api/v1/students', () =>
      dataResponse(pageResponse(hasStudent ? [studentResponse()] : [])),
    ),
  )

  const rootRoute = createRootRoute({ component: Outlet })
  const overviewRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: OverviewPage,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([overviewRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  const queryClient = testQueryClient()
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { queryClient, requests, answers }
}

const summary = () => screen.findByRole('heading', { level: 1 })

function card(heading: string): HTMLElement {
  return screen.getByRole('heading', { name: heading }).closest('[data-slot="card"]') as HTMLElement
}

describe('OverviewPage', () => {
  // Wednesday, 16:25 in Warsaw.
  beforeEach(
    () => void vi.useFakeTimers({ now: new Date('2027-01-13T15:25:00Z'), toFake: ['Date'] }),
  )

  const running = dashboardLessonResponse({
    title: 'Geometry',
    scheduledStart: '2027-01-13T15:00:00Z',
    meetingUrl: 'https://meet.google.com/abc-mnop-xyz',
  })
  const evening = dashboardLessonResponse({
    id: UUID.series,
    title: 'Physics',
    scheduledStart: '2027-01-13T18:00:00Z',
  })

  it('leads with the lesson going on: the call and who is expected in it', async () => {
    renderOverview({
      dashboard: dashboardResponse({ lessons: [running, evening] }),
      participants: [
        lessonParticipantResponse({ fullName: 'Anna Ray' }),
        lessonParticipantResponse({ fullName: 'Mark Levin', status: 'ABSENT' }),
        lessonParticipantResponse({ fullName: 'Olga Kern' }),
      ],
    })

    expect(await summary()).toHaveTextContent(/^2 lessons today, until 8:00\sPM$/)
    const day = card('Geometry')
    expect(within(day).getByText('Now')).toBeInTheDocument()
    expect(within(day).getByText('35 min left')).toBeInTheDocument()
    expect(within(day).getByRole('link', { name: 'Join the call' })).toHaveAttribute(
      'href',
      'https://meet.google.com/abc-mnop-xyz',
    )
    expect(
      await within(day).findByRole('img', { name: 'Anna Ray and Olga Kern' }),
    ).toBeInTheDocument()
    expect(within(day).getAllByRole('listitem')).toHaveLength(2)
  })

  it('shows everyone in the workspace for the next lesson, and the call only shortly before it', async () => {
    vi.setSystemTime(new Date('2027-01-13T14:30:00Z'))
    renderOverview({
      dashboard: dashboardResponse({ lessons: [running] }),
      participants: [
        lessonParticipantResponse({ fullName: 'Anna Ray' }),
        lessonParticipantResponse({ fullName: 'Mark Levin', status: 'ABSENT' }),
      ],
    })

    await summary()
    expect(within(card('Geometry')).getByText('in 30 min')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Join the call' })).not.toBeInTheDocument()
    expect(await screen.findByRole('img', { name: 'Anna Ray and Mark Levin' })).toBeInTheDocument()
  })

  it('moves on to the next day with a lesson once today is over', async () => {
    vi.setSystemTime(new Date('2027-01-13T20:00:00Z'))
    renderOverview({
      dashboard: dashboardResponse({
        lessons: [
          { ...running, status: 'COMPLETED' },
          { ...evening, scheduledStart: '2027-01-14T18:00:00Z' },
        ],
      }),
    })

    expect(await summary()).toHaveTextContent(/^1 lesson today$/)
    const day = card('Physics')
    expect(within(day).getByText('tomorrow')).toBeInTheDocument()
    const agenda = within(day).getByRole('list', { name: 'Thursday, January 14' })
    expect(within(agenda).getAllByRole('listitem')).toHaveLength(1)
  })

  it('keeps today on the card during a lesson that began yesterday', async () => {
    vi.setSystemTime(new Date('2027-01-13T23:10:00Z'))
    renderOverview({
      dashboard: dashboardResponse({
        lessons: [{ ...running, scheduledStart: '2027-01-13T22:30:00Z' }],
      }),
    })

    await summary()
    const day = card('Geometry')
    expect(within(day).getByText('20 min left')).toBeInTheDocument()
    expect(within(day).getByText(/^11:30\sPM–12:30\sAM$/)).toBeInTheDocument()
    expect(within(day).getByRole('list', { name: 'Thursday, January 14' })).toBeInTheDocument()
  })

  it('leaves a cancelled lesson in the day but out of every count', async () => {
    renderOverview({
      dashboard: dashboardResponse({ lessons: [running, { ...evening, status: 'CANCELLED' }] }),
    })

    expect(await summary()).toHaveTextContent(/^1 lesson today, until 5:00\sPM$/)
    const cancelled = within(card('Geometry')).getByRole('link', { name: /Physics/ })
    expect(cancelled).toHaveTextContent('Cancelled')
    const week = card('This week')
    expect(within(week).getByText('1 lesson, 1 h')).toBeInTheDocument()
    expect(within(week).getAllByText('Free')).toHaveLength(6)
  })

  it('lists the homework to review with its deadline and the students who handed in', async () => {
    const homework = (index: number) =>
      dashboardHomeworkResponse({
        id: `00000000-0000-4000-8000-00000000000${index}`,
        title: `Homework ${index}`,
      })
    renderOverview({
      dashboard: dashboardResponse({
        homeworks: [
          dashboardHomeworkResponse({
            title: 'Essay',
            workspaceName: 'English B2',
            dueDate: '2027-01-12T22:00:00Z',
            students: ['Anna Ray', 'Mark Levin', 'Olga Kern'].map((fullName) => ({
              fullName,
              photoUrl: null,
            })),
            toReview: 7,
          }),
          ...Array.from({ length: 8 }, (_, index) => homework(index + 1)),
        ],
      }),
    })

    await summary()
    const review = card('To review')
    expect(within(review).getByText('9 assignments')).toBeInTheDocument()
    const essay = within(review).getByRole('link', { name: /Essay/ })
    expect(essay).toHaveTextContent('English B2')
    expect(essay).toHaveTextContent('yesterday')
    expect(
      within(essay).getByRole('img', { name: 'Anna Ray, Mark Levin, Olga Kern, and +4' }),
    ).toBeInTheDocument()

    expect(within(review).getAllByRole('listitem')).toHaveLength(8)
    await userEvent.click(within(review).getByRole('button', { name: 'Show all' }))
    expect(within(review).getAllByRole('listitem')).toHaveLength(9)
  })

  it('sums debts per currency and sets what came in against what was earned', async () => {
    const debt = { tutorStudentId: UUID.rosterEntry, fullName: 'Anna Ray' }
    renderOverview({
      dashboard: dashboardResponse({
        debts: [
          { ...debt, currency: 'PLN', balance: '-180.00' },
          { ...debt, currency: 'EUR', balance: '-60.00' },
          {
            tutorStudentId: UUID.otherRosterEntry,
            fullName: 'Mark Levin',
            currency: 'PLN',
            balance: '-90.00',
          },
        ],
        month: [{ currency: 'PLN', earned: '800.00', received: '200.00' }],
      }),
    })

    await summary()
    const money = card('Owed to you')
    expect(within(money).getByText('2 students')).toBeInTheDocument()
    expect(within(money).getByText(/^zł\s?270\.00$/)).toBeInTheDocument()
    const anna = within(money).getByRole('link', { name: /Anna Ray/ })
    expect(anna).toHaveTextContent(/zł\s?180\.00€60\.00/)
    const received = within(money).getByRole('progressbar', { name: 'Received in January' })
    expect(received).toHaveAttribute('aria-valuenow', '25')
  })

  it('walks a new account to its first lesson', async () => {
    renderOverview({ hasStudent: false })

    expect(await summary()).toHaveTextContent('Welcome to Lumen')
    expect(screen.getByText('Done')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'New workspace' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Invite student' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add lesson' })).toBeInTheDocument()
  })

  it('shows a tutor who is set up an empty dashboard, not the first steps', async () => {
    renderOverview()

    expect(await summary()).toHaveTextContent('No lessons today')
    expect(screen.getByText('No lessons in the next two weeks')).toBeInTheDocument()
    expect(screen.getByText('Nobody owes you')).toBeInTheDocument()
    expect(screen.getByText('Nothing to review')).toBeInTheDocument()
  })

  it('asks for workspaces and students only when the dashboard is empty', async () => {
    const { requests } = renderOverview({ dashboard: dashboardResponse({ lessons: [evening] }) })

    await summary()
    expect(requests).not.toContain('/workspaces')
    expect(requests).not.toContain('/students')
  })

  it('offers to try again when the dashboard does not load', async () => {
    renderOverview({ dashboard: dashboardResponse({ lessons: [evening] }), failures: 1 })

    const alert = await screen.findByRole('alert')
    await userEvent.click(within(alert).getByRole('button'))

    expect(await summary()).toHaveTextContent(/^1 lesson today/)
  })

  it('keeps what is on the screen when a refresh fails', async () => {
    const { queryClient, answers } = renderOverview({
      dashboard: dashboardResponse({ lessons: [evening] }),
    })
    await summary()

    answers.failures = 1
    await act(() => queryClient.refetchQueries({ queryKey: queryKeys.dashboard }))

    await waitFor(() =>
      expect(queryClient.getQueryState(queryKeys.dashboard)?.status).toBe('error'),
    )
    expect(screen.getByRole('heading', { name: 'Physics' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
