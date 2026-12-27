import type { ComponentProps } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import type { CreateLessonRequest, CreateLessonSeriesRequest } from '@/shared/api'
import { dataResponse, datesTaken } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import {
  UUID,
  integrationResponse,
  lessonResponse,
  lessonSeriesResponse,
  meetingResponse,
  pageResponse,
  userResponse,
  workspaceResponse,
  workspaceSummaryResponse,
} from '@/test/fixtures'
import { CreateLessonDialog } from './create-lesson-dialog'
import { queryWrapper, testQueryClient } from '@/test/query-client'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    Link: ({ to, children, ...rest }: { to: string } & ComponentProps<'a'>) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
  }
})

function renderDialog(props: Partial<Parameters<typeof CreateLessonDialog>[0]> = {}) {
  const queryClient = testQueryClient()
  const onOpenChange = vi.fn()
  const wrapper = queryWrapper(queryClient)
  render(
    <CreateLessonDialog
      open
      onOpenChange={onOpenChange}
      timezone="Europe/Warsaw"
      initialDate="2026-09-01"
      initialTime="19:00"
      {...props}
    />,
    { wrapper },
  )
  return { onOpenChange, queryClient }
}

beforeEach(() => {
  vi.clearAllMocks()
  server.use(http.get('/api/v1/workspaces', () => dataResponse(pageResponse([]))))
})

const MEET = 'https://meet.google.com/abc-mnop-xyz'

describe('CreateLessonDialog', () => {
  it('locks the workspace it was opened from and sends it', async () => {
    let body: CreateLessonRequest | undefined
    server.use(
      http.get('/api/v1/workspaces', () => dataResponse(pageResponse([workspaceSummaryResponse()]))),
      http.get('/api/v1/workspaces/:workspaceId', () => dataResponse(workspaceResponse())),
      http.post('/api/v1/lessons', async ({ request }) => {
        body = (await request.json()) as CreateLessonRequest
        return dataResponse(lessonResponse(), { status: 201 })
      }),
    )
    renderDialog({ workspaceId: UUID.workspace })

    expect(await screen.findByText('Math tutoring')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Workspace' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Create lesson' }))

    await waitFor(() => expect(body?.workspaceId).toBe(UUID.workspace))
  })

  it('submits 19:00 Warsaw as 17:00Z for an hour, without a price, and closes', async () => {
    let body: CreateLessonRequest | undefined
    server.use(
      http.post('/api/v1/lessons', async ({ request }) => {
        body = (await request.json()) as CreateLessonRequest
        return dataResponse(lessonResponse(), { status: 201 })
      }),
    )
    const { onOpenChange } = renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Create lesson' }))

    await waitFor(() => expect(body?.scheduledStart).toBe('2026-09-01T17:00:00.000Z'))
    expect(body).toMatchObject({ durationMinutes: 60 })
    expect(body).not.toHaveProperty('price')
    expect(body).not.toHaveProperty('currency')
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('sends price and currency together when a price is entered', async () => {
    let body: CreateLessonRequest | undefined
    server.use(
      http.post('/api/v1/lessons', async ({ request }) => {
        body = (await request.json()) as CreateLessonRequest
        return dataResponse(lessonResponse(), { status: 201 })
      }),
    )
    renderDialog()

    await userEvent.type(screen.getByLabelText('Price'), '150')
    await userEvent.click(screen.getByRole('button', { name: 'Create lesson' }))

    await waitFor(() => expect(body?.price).toBe('150'))
    expect(body?.currency).toBe('EUR')
  })

  it('rejects a nonexistent local time (DST spring-forward gap)', async () => {
    renderDialog({ initialDate: '2026-03-29', initialTime: '02:30' })

    const submit = screen.getByRole('button', { name: 'Create lesson' })
    await waitFor(() => expect(submit).toBeDisabled())
  })
})

const ZOOM = 'https://us05web.zoom.us/j/85746065432?pwd=abc'

function zoomConnected(enabled = true) {
  server.use(
    http.get('*/api/v1/integrations', () =>
      dataResponse([
        integrationResponse(),
        integrationResponse({
          provider: 'ZOOM',
          accountEmail: 'ann@zoom.example',
          permissions: [{ permission: 'ZOOM_MEETING', enabled }],
        }),
      ]),
    ),
  )
}

async function choose(user: ReturnType<typeof userEvent.setup>, provider: RegExp) {
  await user.click(screen.getByRole('button', { name: 'Generate a meeting' }))
  await waitFor(() =>
    expect(screen.getByRole('menuitem', { name: provider })).not.toHaveTextContent('Connect'),
  )
  await user.click(screen.getByRole('menuitem', { name: provider }))
}

function captureCreates() {
  const bodies: CreateLessonRequest[] = []
  server.use(
    http.post('/api/v1/lessons', async ({ request }) => {
      bodies.push((await request.json()) as CreateLessonRequest)
      return dataResponse(lessonResponse(), { status: 201 })
    }),
  )
  return bodies
}

describe('CreateLessonDialog — generated meetings', () => {
  it.each([
    {
      provider: /Google Meet/,
      setup: () => {},
      shown: 'abc-mnop-xyz',
      meeting: {
        meetingUrl: MEET,
        meetingPlatform: 'GOOGLE_MEET',
        meetingId: 'spaces/jQCFfuBOdN5z',
      },
    },
    {
      provider: /Zoom/,
      setup: () => zoomConnected(),
      shown: '85746065432',
      meeting: { meetingUrl: ZOOM, meetingPlatform: 'ZOOM', meetingId: '85746065432' },
    },
  ])(
    'generates a $provider link, saves nothing before submit, sends it, and starts the next lesson clean',
    async ({ provider, setup, shown, meeting }) => {
      const user = userEvent.setup()
      setup()
      const bodies = captureCreates()
      renderDialog()

      await choose(user, provider)

      expect(await screen.findByText(shown)).toBeInTheDocument()
      expect(screen.getByLabelText('Meeting link')).toHaveValue(meeting.meetingUrl)
      expect(bodies).toHaveLength(0)
      await user.click(screen.getByRole('button', { name: 'Create lesson' }))
      await waitFor(() => expect(bodies).toEqual([expect.objectContaining(meeting)]))
      await waitFor(() => expect(screen.getByLabelText('Meeting link')).toHaveValue(''))
      await user.click(screen.getByRole('button', { name: 'Create lesson' }))
      await waitFor(() => expect(bodies).toHaveLength(2))
      expect(bodies[1]).not.toHaveProperty('meetingUrl')
      expect(bodies[1]).not.toHaveProperty('meetingPlatform')
      expect(bodies[1]).not.toHaveProperty('meetingId')
    },
  )

  it.each([
    {
      provider: /Google Meet/,
      setup: () =>
        server.use(
          http.get('*/api/v1/integrations', () =>
            dataResponse([
              integrationResponse({ permissions: [{ permission: 'MEET', enabled: false }] }),
            ]),
          ),
        ),
    },
    { provider: /Zoom/, setup: () => zoomConnected(false) },
  ])(
    'sends the tutor to settings without creating a link when $provider is off',
    async ({ provider, setup }) => {
      const user = userEvent.setup()
      let requested = 0
      setup()
      server.use(
        http.post('*/api/v1/lessons/meetings', () => {
          requested += 1
          return dataResponse(meetingResponse())
        }),
      )
      renderDialog()

      await user.click(screen.getByRole('button', { name: 'Generate a meeting' }))
      const item = await screen.findByRole('menuitem', { name: provider })
      await waitFor(() => expect(item).toHaveTextContent('Connect'))
      await user.click(item)

      expect(item).toHaveAttribute('href', '/settings/integrations')
      expect(requested).toBe(0)
    },
  )

  it('keeps every entered value when Google Meet fails', async () => {
    const user = userEvent.setup()
    server.use(
      http.post('*/api/v1/lessons/meetings', () =>
        HttpResponse.json(
          {
            status: 502,
            message: 'Google Meet could not create a link',
            timestamp: '2026-10-13T10:00:00Z',
          },
          { status: 502 },
        ),
      ),
    )
    renderDialog()

    await user.type(screen.getByLabelText('Title'), 'Past simple')
    await choose(user, /Google Meet/)

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Google Meet did not create a link. Try again.'),
    )
    expect(screen.getByLabelText('Title')).toHaveValue('Past simple')
    expect(screen.getByLabelText('Meeting link')).toHaveValue('')
  })

  it('drops the Meet space once the tutor replaces the link', async () => {
    const user = userEvent.setup()
    const bodies = captureCreates()
    renderDialog()

    await choose(user, /Google Meet/)
    await screen.findByText('abc-mnop-xyz')
    await user.click(screen.getByRole('button', { name: 'Remove link' }))
    await user.type(screen.getByLabelText('Meeting link'), 'https://zoom.us/j/1')
    await user.click(screen.getByRole('button', { name: 'Create lesson' }))

    await waitFor(() => expect(bodies[0]?.meetingUrl).toBe('https://zoom.us/j/1'))
    expect(bodies[0]).not.toHaveProperty('meetingPlatform')
    expect(bodies[0]).not.toHaveProperty('meetingId')
  })

  function gatedMeeting() {
    let release = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const served = { count: 0 }
    server.use(
      http.post('*/api/v1/lessons/meetings', async () => {
        await gate
        served.count += 1
        return dataResponse(meetingResponse())
      }),
    )
    return { release, served }
  }

  it('blocks submitting while the link is being created', async () => {
    const user = userEvent.setup()
    const { release } = gatedMeeting()
    renderDialog()

    await choose(user, /Google Meet/)

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Create lesson' })).toBeDisabled(),
    )
    release()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create lesson' })).toBeEnabled())
  })

  it('drops a link that arrives after the dialog was closed', async () => {
    const user = userEvent.setup()
    const { release, served } = gatedMeeting()
    renderDialog()

    await choose(user, /Google Meet/)
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    release()
    await waitFor(() => expect(served.count).toBe(1))

    expect(screen.getByLabelText('Meeting link')).toHaveValue('')
    expect(screen.queryByText('abc-mnop-xyz')).not.toBeInTheDocument()
  })
})

const SKIP = 'Create without them'

type SeriesRequest = { skipConflicts: string | null; body: CreateLessonSeriesRequest }

// Answers the requests for a series one by one; the last answer repeats.
function captureSeries(...answers: (() => Response | Promise<Response>)[]) {
  const requests: SeriesRequest[] = []
  server.use(
    http.post('/api/v1/lessons/series', async ({ request }) => {
      requests.push({
        skipConflicts: new URL(request.url).searchParams.get('skipConflicts'),
        body: (await request.json()) as CreateLessonSeriesRequest,
      })
      return answers[Math.min(requests.length, answers.length) - 1]()
    }),
  )
  return requests
}

const created = () => dataResponse(lessonSeriesResponse({ remainingLessons: 11 }), { status: 201 })
const taken = () => datesTaken('2026-09-08T17:00:00Z', '2026-09-15T17:00:00Z')

const repeatSwitch = () => screen.getByRole('switch', { name: 'Repeat' })
const createLessons = () => screen.getByRole('button', { name: /Create lessons$/ })

describe('CreateLessonDialog — a series', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-08-20T10:00:00Z') })
    Element.prototype.scrollIntoView = vi.fn()
    server.use(
      http.get('*/api/v1/users/me', () => dataResponse(userResponse({ locale: 'en-GB' }))),
      http.get('/api/v1/workspaces', () => dataResponse(pageResponse([workspaceSummaryResponse()]))),
      http.get('/api/v1/workspaces/:workspaceId', () => dataResponse(workspaceResponse())),
    )
  })

  it('sends every field of a series that ends on a date, with the locked workspace', async () => {
    const user = userEvent.setup()
    const requests = captureSeries(created)
    const { onOpenChange } = renderDialog({ workspaceId: UUID.workspace })

    await user.click(repeatSwitch())
    await user.click(screen.getByRole('button', { name: 'Thursday' }))
    await user.click(screen.getByRole('combobox', { name: 'How often' }))
    await user.click(await screen.findByRole('option', { name: 'Every 2 weeks' }))
    await user.type(screen.getByLabelText('Title'), 'Past simple')
    await user.type(screen.getByLabelText('Description'), 'Bring the workbook')
    await user.type(screen.getByLabelText('Meeting link'), 'https://zoom.us/j/1')
    await user.type(screen.getByLabelText('Price'), '150')
    await user.click(createLessons())

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(requests).toEqual([
      {
        skipConflicts: 'false',
        body: {
          workspaceId: UUID.workspace,
          title: 'Past simple',
          description: 'Bring the workbook',
          meetingUrl: 'https://zoom.us/j/1',
          durationMinutes: 60,
          price: '150',
          currency: 'EUR',
          weekdays: ['TU', 'TH'],
          intervalWeeks: 2,
          startTime: '19:00',
          firstDate: '2026-09-01',
          endDate: '2026-11-24',
        },
      },
    ])
    expect(toast.success).toHaveBeenCalledExactlyOnceWith('11 lessons created')
  })

  it('sends the number of lessons instead of the last day', async () => {
    const user = userEvent.setup()
    const requests = captureSeries(created)
    renderDialog()

    await user.click(repeatSwitch())
    await user.click(screen.getByRole('button', { name: 'After some lessons' }))
    await user.clear(screen.getByLabelText('Number of lessons'))
    await user.type(screen.getByLabelText('Number of lessons'), '5')
    await user.click(createLessons())

    await waitFor(() => expect(requests).toHaveLength(1))
    expect(requests[0].body).toEqual({
      durationMinutes: 60,
      weekdays: ['TU'],
      intervalWeeks: 1,
      startTime: '19:00',
      firstDate: '2026-09-01',
      lessonCount: 5,
    })
  })

  it('sends only the link of a generated meeting', async () => {
    const user = userEvent.setup()
    const requests = captureSeries(created)
    renderDialog()

    await user.click(repeatSwitch())
    await choose(user, /Google Meet/)
    await screen.findByText('abc-mnop-xyz')
    await user.click(createLessons())

    await waitFor(() => expect(requests).toHaveLength(1))
    expect(requests[0].body.meetingUrl).toBe(MEET)
    expect(requests[0].body).not.toHaveProperty('meetingPlatform')
    expect(requests[0].body).not.toHaveProperty('meetingId')
  })

  it('creates a single lesson once the switch is off again', async () => {
    const user = userEvent.setup()
    const lessons = captureCreates()
    renderDialog()

    await user.click(repeatSwitch())
    await user.click(repeatSwitch())
    expect(screen.queryByRole('group', { name: 'On these days' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Create lesson' }))

    await waitFor(() => expect(lessons).toHaveLength(1))
    expect(lessons[0].scheduledStart).toBe('2026-09-01T17:00:00.000Z')
  })

  it('blocks submitting a first date after the last day', async () => {
    const user = userEvent.setup()
    renderDialog()

    await user.click(repeatSwitch())
    await user.clear(screen.getByLabelText('Date'))
    await user.type(screen.getByLabelText('Date'), '2026-12-01')

    expect(await screen.findByText('Pick December 1 or a later day.')).toBeInTheDocument()
    expect(createLessons()).toBeDisabled()
  })

  it('lists the taken dates, keeps the values and creates the rest only when asked', async () => {
    const user = userEvent.setup()
    const requests = captureSeries(taken, created)
    const { onOpenChange } = renderDialog()

    await user.click(repeatSwitch())
    await user.type(screen.getByLabelText('Title'), 'Past simple')
    await user.click(createLessons())

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('2 dates are already taken')
    expect(alert).toHaveTextContent('Tue 8 September, 19:00')
    expect(alert).toHaveTextContent('Tue 15 September, 19:00')
    expect(screen.getByLabelText('Title')).toHaveValue('Past simple')
    expect(requests).toHaveLength(1)
    expect(toast.success).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: SKIP }))

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false))
    expect(requests[1]).toEqual({ skipConflicts: 'true', body: requests[0].body })
    expect(toast.success).toHaveBeenCalledExactlyOnceWith('11 lessons created')
  })

  it('drops the taken dates once a value changes', async () => {
    const user = userEvent.setup()
    captureSeries(taken)
    renderDialog()

    await user.click(repeatSwitch())
    await user.click(createLessons())
    await screen.findByRole('button', { name: SKIP })
    await user.click(screen.getByRole('button', { name: 'Thursday' }))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('offers nothing to skip when no date is free', async () => {
    const user = userEvent.setup()
    const requests = captureSeries(taken)
    const { onOpenChange } = renderDialog()

    await user.click(repeatSwitch())
    await user.click(createLessons())
    await user.click(await screen.findByRole('button', { name: SKIP }))

    expect(
      await screen.findByText('No date is free. Change the days or the time.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: SKIP })).not.toBeInTheDocument()
    expect(requests).toHaveLength(2)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('starts over after it was closed', async () => {
    const user = userEvent.setup()
    captureSeries(taken)
    renderDialog()

    await user.click(repeatSwitch())
    await user.type(screen.getByLabelText('Title'), 'Past simple')
    await user.click(createLessons())
    await screen.findByRole('alert')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(repeatSwitch()).not.toBeChecked()
    expect(screen.getByLabelText('Title')).toHaveValue('')
  })

  it('waits for the answer before it closes', async () => {
    const user = userEvent.setup()
    let answer = () => {}
    const gate = new Promise<void>((resolve) => {
      answer = resolve
    })
    captureSeries(async () => {
      await gate
      return taken()
    })
    const { onOpenChange } = renderDialog()

    await user.click(repeatSwitch())
    await user.click(createLessons())
    await waitFor(() => expect(createLessons()).toBeDisabled())
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    answer()

    expect(await screen.findByRole('alert')).toHaveTextContent('2 dates are already taken')
    expect(onOpenChange).not.toHaveBeenCalled()
  })
})
