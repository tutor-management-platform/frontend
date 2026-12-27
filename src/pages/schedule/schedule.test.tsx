import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { z } from 'zod'
import { dataResponse, datesTaken } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import userEvent from '@testing-library/user-event'
import {
  lessonResponse,
  lessonSeriesResponse,
  lessonSummaryResponse,
  pageResponse,
  userResponse,
  UUID,
} from '@/test/fixtures'
import { SchedulePage } from '@/pages/schedule'

// The main regression suite of the tab: a UTC instant must land in the right
// grid cell for whatever IANA zone the profile carries (SCHEDULE.md §9).

const scheduleSearchSchema = z.object({
  view: z.enum(['day', 'week', 'month']).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  workspaceId: z.uuid().optional(),
  lesson: z.uuid().optional(),
})

function renderSchedule(path: string) {
  const rootRoute = createRootRoute({ component: Outlet })
  const scheduleRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/schedule',
    validateSearch: scheduleSearchSchema,
    component: SchedulePage,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([scheduleRoute]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <RouterProvider router={router as any} />
    </QueryClientProvider>,
  )
}

function mockBackend({
  timezone,
  lessons = [],
  lessonDetail,
  onLessonsRequest,
}: {
  timezone: string
  lessons?: ReturnType<typeof lessonSummaryResponse>[]
  lessonDetail?: ReturnType<typeof lessonResponse>
  onLessonsRequest?: (url: URL) => void
}) {
  server.use(
    // en-GB: Monday week start, 24h clock — matches the spec's Warsaw examples.
    http.get('/api/v1/users/me', () => dataResponse(userResponse({ timezone, locale: 'en-GB' }))),
    http.get('/api/v1/workspaces', () => dataResponse(pageResponse([]))),
    http.get('/api/v1/lessons', ({ request }) => {
      onLessonsRequest?.(new URL(request.url))
      return dataResponse(lessons)
    }),
    http.get('/api/v1/lessons/:lessonId', () =>
      lessonDetail
        ? dataResponse(lessonDetail)
        : HttpResponse.json({ message: 'Lesson not found' }, { status: 404 }),
    ),
  )
}

// 2026-09-01T23:30:00Z: still Sep 1 in New York (19:30), already Sep 2 in
// Warsaw (01:30).
const LATE_LESSON = lessonSummaryResponse({
  scheduledStart: '2026-09-01T23:30:00Z',
  title: 'Midnight grammar',
})

async function monthCell(dayKey: string) {
  const overlay = await screen.findByRole('button', { name: dayKey })
  return overlay.parentElement as HTMLElement
}

describe('SchedulePage', () => {
  it('places a UTC lesson in the Sep 2 cell for Europe/Warsaw', async () => {
    mockBackend({ timezone: 'Europe/Warsaw', lessons: [LATE_LESSON] })
    renderSchedule('/schedule?view=month&date=2026-09-15')

    const cell = await monthCell('2026-09-02')
    expect(await within(cell).findByText('Midnight grammar')).toBeInTheDocument()
    expect(within(cell).getByText('1:30')).toBeInTheDocument()
  })

  it('places the same lesson in the Sep 1 cell for America/New_York', async () => {
    mockBackend({ timezone: 'America/New_York', lessons: [LATE_LESSON] })
    renderSchedule('/schedule?view=month&date=2026-09-15')

    const cell = await monthCell('2026-09-01')
    expect(await within(cell).findByText('Midnight grammar')).toBeInTheDocument()
  })

  it('requests the window of the visible Warsaw month grid', async () => {
    const urls: URL[] = []
    mockBackend({ timezone: 'Europe/Warsaw', onLessonsRequest: (url) => urls.push(url) })
    renderSchedule('/schedule?view=month&date=2026-09-15')

    await waitFor(() => expect(urls.length).toBeGreaterThan(0))
    // Spec example: the September 2026 grid in Warsaw starts Aug 31 00:00
    // CEST and spans 42 days.
    expect(urls[0].searchParams.get('from')).toBe('2026-08-30T22:00:00.000Z')
    expect(urls[0].searchParams.get('to')).toBe('2026-10-11T22:00:00.000Z')
  })

  it('shows a lesson crossing midnight in both week days', async () => {
    // 21:30Z = 23:30 local in Warsaw (CEST); +60min ends 00:30 on Sep 2.
    mockBackend({
      timezone: 'Europe/Warsaw',
      lessons: [
        lessonSummaryResponse({
          scheduledStart: '2026-09-01T21:30:00Z',
          title: 'Midnight grammar',
        }),
      ],
    })
    renderSchedule('/schedule?view=week&date=2026-09-02')

    // Desktop and mobile grids both exist in jsdom (CSS hides one). The
    // desktop week renders two segments — one per adjacent day.
    const titles = await screen.findAllByText('Midnight grammar')
    expect(titles.length).toBeGreaterThanOrEqual(2)
  })

  it('forwards the workspace filter from the URL into the API query', async () => {
    const urls: URL[] = []
    mockBackend({ timezone: 'Europe/Warsaw', onLessonsRequest: (url) => urls.push(url) })
    renderSchedule(`/schedule?view=month&date=2026-09-15&workspaceId=${UUID.workspace}`)

    await waitFor(() => expect(urls.length).toBeGreaterThan(0))
    expect(urls[0].searchParams.get('workspaceId')).toBe(UUID.workspace)
  })

  it('opens a lesson from the calendar and shows the fields the summary lacks', async () => {
    const urls: URL[] = []
    mockBackend({
      timezone: 'Europe/Warsaw',
      lessons: [lessonSummaryResponse({ title: 'Past simple' })],
      lessonDetail: lessonResponse({
        title: 'Past simple',
        description: 'Irregular verbs, part 2',
        meetingUrl: 'https://meet.example.com/abc',
        price: '25.50',
        currency: 'EUR',
      }),
      onLessonsRequest: (url) => urls.push(url),
    })
    renderSchedule('/schedule?view=month&date=2026-09-15')

    const cell = await monthCell('2026-09-01')
    await userEvent.click(await within(cell).findByRole('button', { name: /Past simple/ }))

    const sheet = await screen.findByRole('dialog')
    expect(await within(sheet).findByText('Irregular verbs, part 2')).toBeInTheDocument()
    const link = within(sheet).getByRole('link', { name: /meet\.example\.com/ })
    expect(link).toHaveAttribute('href', 'https://meet.example.com/abc')
    expect(link).toHaveAttribute('target', '_blank')
    expect(within(sheet).getByText('€25.50')).toBeInTheDocument()
    expect(urls).toHaveLength(1)
  })

  it('creates a lesson from an empty slot of the day in the tutor time zone', async () => {
    const created: unknown[] = []
    mockBackend({ timezone: 'Europe/Warsaw' })
    server.use(
      http.post('/api/v1/lessons', async ({ request }) => {
        created.push(await request.json())
        return dataResponse(lessonResponse(), { status: 201 })
      }),
    )
    renderSchedule('/schedule?view=day&date=2026-09-15')

    const slots = await screen.findAllByRole('button', { name: 'Add lesson' })
    fireEvent.click(slots[0])
    await userEvent.type(await screen.findByLabelText('Title'), 'Past simple')
    await userEvent.click(screen.getByRole('button', { name: 'Create' }))

    await waitFor(() =>
      expect(created).toEqual([
        expect.objectContaining({
          title: 'Past simple',
          scheduledStart: '2026-09-15T10:00:00.000Z',
          durationMinutes: 60,
        }),
      ]),
    )
  })

  it('creates a weekly series from a slot, leaving out a taken date, and shows its lessons', async () => {
    const sent: { skipConflicts: string | null; body: unknown }[] = []
    const lessons: ReturnType<typeof lessonSummaryResponse>[] = []
    Element.prototype.scrollIntoView = vi.fn()
    mockBackend({ timezone: 'Europe/Warsaw', lessons })
    server.use(
      http.post('/api/v1/lessons/series', async ({ request }) => {
        const skipConflicts = new URL(request.url).searchParams.get('skipConflicts')
        sent.push({ skipConflicts, body: await request.json() })
        if (skipConflicts !== 'true') return datesTaken('2026-09-22T10:00:00Z')
        lessons.push(
          lessonSummaryResponse({
            title: 'Past simple',
            seriesId: UUID.series,
            scheduledStart: '2026-09-15T10:00:00Z',
          }),
        )
        return dataResponse(lessonSeriesResponse(), { status: 201 })
      }),
    )
    renderSchedule('/schedule?view=day&date=2026-09-15')

    fireEvent.click((await screen.findAllByRole('button', { name: 'Add lesson' }))[0])
    await userEvent.type(await screen.findByLabelText('Title'), 'Past simple')
    await userEvent.click(screen.getByRole('button', { name: 'Does not repeat' }))
    await userEvent.click(await screen.findByRole('switch', { name: 'Repeat' }))
    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: 'Create lessons' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Create without them' }))

    await waitFor(() => expect(screen.queryByLabelText('Title')).not.toBeInTheDocument())
    expect(await screen.findByRole('button', { name: /Past simple/ })).toBeInTheDocument()
    const body = {
      title: 'Past simple',
      durationMinutes: 60,
      weekdays: ['TU'],
      intervalWeeks: 1,
      startTime: '12:00',
      firstDate: '2026-09-15',
      endDate: '2026-12-08',
    }
    expect(sent).toEqual([
      { skipConflicts: 'false', body },
      { skipConflicts: 'true', body },
    ])
  })

  it('locks the calendar until the answer to a new series arrives', async () => {
    let answer = () => {}
    const gate = new Promise<void>((resolve) => {
      answer = resolve
    })
    Element.prototype.scrollIntoView = vi.fn()
    mockBackend({ timezone: 'Europe/Warsaw', lessons: [] })
    server.use(
      http.post('/api/v1/lessons/series', async () => {
        await gate
        return datesTaken('2026-09-22T10:00:00Z')
      }),
    )
    renderSchedule('/schedule?view=day&date=2026-09-15')

    fireEvent.click((await screen.findAllByRole('button', { name: 'Add lesson' }))[0])
    await userEvent.click(await screen.findByRole('button', { name: 'Does not repeat' }))
    await userEvent.click(await screen.findByRole('switch', { name: 'Repeat' }))
    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: 'Create lessons' }))

    const calendar = screen.getByLabelText('Schedule', { selector: 'section' })
    await waitFor(() => expect(calendar).toHaveAttribute('inert'))
    answer()
    expect(await screen.findByRole('alert')).toHaveTextContent('1 date is already taken')
    expect(calendar).not.toHaveAttribute('inert')
  })

  it('asks which lessons to change when a lesson of a series is edited in the calendar', async () => {
    const saved: { scope: string | null; body: unknown }[] = []
    const lesson = {
      title: 'Past simple',
      seriesId: UUID.series,
      scheduledStart: '2026-09-15T10:00:00Z',
    }
    mockBackend({
      timezone: 'Europe/Warsaw',
      lessons: [lessonSummaryResponse(lesson)],
      lessonDetail: lessonResponse(lesson),
    })
    server.use(
      http.patch('/api/v1/lessons/:lessonId', async ({ request }) => {
        const scope = new URL(request.url).searchParams.get('scope')
        saved.push({ scope, body: await request.json() })
        return dataResponse(lessonResponse(lesson))
      }),
    )
    renderSchedule('/schedule?view=day&date=2026-09-15')

    await userEvent.click(await screen.findByRole('button', { name: /Past simple/ }))
    await userEvent.type(await screen.findByLabelText('Title'), ' tense')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    const question = await screen.findByRole('alertdialog')
    await userEvent.click(
      within(question).getByRole('radio', { name: /^This and following lessons/ }),
    )
    await userEvent.click(within(question).getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(screen.queryByLabelText('Title')).not.toBeInTheDocument())
    expect(saved).toEqual([{ scope: 'following', body: { title: 'Past simple tense' } }])
  })

  it('shows a not-found state for a lesson that does not exist', async () => {
    mockBackend({ timezone: 'Europe/Warsaw' })
    renderSchedule(`/schedule?view=month&date=2026-09-15&lesson=${UUID.lesson}`)

    const sheet = await screen.findByRole('dialog')
    expect(await within(sheet).findByText('Lesson not found')).toBeInTheDocument()

    await userEvent.click(within(sheet).getByRole('button', { name: 'Back to calendar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('retries a lesson that failed to load', async () => {
    mockBackend({ timezone: 'Europe/Warsaw' })
    let attempts = 0
    server.use(
      http.get('/api/v1/lessons/:lessonId', () => {
        attempts += 1
        return attempts === 1
          ? HttpResponse.json({ message: 'Boom' }, { status: 500 })
          : dataResponse(lessonResponse({ description: 'Irregular verbs, part 2' }))
      }),
    )
    renderSchedule(`/schedule?view=month&date=2026-09-15&lesson=${UUID.lesson}`)

    const sheet = await screen.findByRole('dialog')
    expect(await within(sheet).findByText('Could not load the lesson')).toBeInTheDocument()

    await userEvent.click(within(sheet).getByRole('button', { name: 'Retry' }))
    expect(await within(sheet).findByText('Irregular verbs, part 2')).toBeInTheDocument()
    expect(attempts).toBe(2)
  })
})
