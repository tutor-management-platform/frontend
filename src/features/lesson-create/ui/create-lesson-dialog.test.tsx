import type { ComponentProps, ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import type { CreateLessonRequest } from '@/shared/api'
import { server } from '@/test/mocks/server'
import {
  UUID,
  integrationResponse,
  lessonResponse,
  meetingResponse,
  pageResponse,
  workspaceSummaryResponse,
} from '@/test/fixtures'
import { CreateLessonDialog } from './create-lesson-dialog'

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
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const onOpenChange = vi.fn()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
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
  server.use(http.get('/api/workspaces', () => HttpResponse.json(pageResponse([]))))
})

const MEET = 'https://meet.google.com/abc-mnop-xyz'

async function chooseGoogleMeet(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Generate a meeting' }))
  await waitFor(() =>
    expect(screen.getByRole('menuitem', { name: /Google Meet/ })).not.toHaveTextContent('Connect'),
  )
  await user.click(screen.getByRole('menuitem', { name: /Google Meet/ }))
}

describe('CreateLessonDialog', () => {
  it('locks the workspace it was opened from and sends it', async () => {
    let body: CreateLessonRequest | undefined
    server.use(
      http.get('/api/workspaces', () =>
        HttpResponse.json(pageResponse([workspaceSummaryResponse()])),
      ),
      http.post('/api/lessons', async ({ request }) => {
        body = (await request.json()) as CreateLessonRequest
        return HttpResponse.json(lessonResponse(), { status: 201 })
      }),
    )
    renderDialog({ workspaceId: UUID.workspace })

    expect(await screen.findByText('Math tutoring')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Workspace' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Create lesson' }))

    await waitFor(() => expect(body?.workspaceId).toBe(UUID.workspace))
  })

  it('sends the wall-clock time as a UTC instant', async () => {
    let body: CreateLessonRequest | undefined
    server.use(
      http.post('/api/lessons', async ({ request }) => {
        body = (await request.json()) as CreateLessonRequest
        return HttpResponse.json(lessonResponse(), { status: 201 })
      }),
    )
    const { onOpenChange } = renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Create lesson' }))

    // 19:00 in Warsaw (CEST, UTC+2) on Sep 1 2026 = 17:00Z.
    await waitFor(() => expect(body?.scheduledStart).toBe('2026-09-01T17:00:00.000Z'))
    expect(body?.durationMinutes).toBe(60)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('omits currency when no price is entered', async () => {
    let body: CreateLessonRequest | undefined
    server.use(
      http.post('/api/lessons', async ({ request }) => {
        body = (await request.json()) as CreateLessonRequest
        return HttpResponse.json(lessonResponse(), { status: 201 })
      }),
    )
    renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Create lesson' }))

    await waitFor(() => expect(body).toBeDefined())
    expect(body?.price).toBeUndefined()
    expect(body?.currency).toBeUndefined()
  })

  it('sends price and currency together when a price is entered', async () => {
    let body: CreateLessonRequest | undefined
    server.use(
      http.post('/api/lessons', async ({ request }) => {
        body = (await request.json()) as CreateLessonRequest
        return HttpResponse.json(lessonResponse(), { status: 201 })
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

  it('copies a typed meeting link', async () => {
    const user = userEvent.setup()
    renderDialog()

    await user.type(screen.getByLabelText('Meeting link'), 'https://zoom.us/j/1')
    await user.click(screen.getByRole('button', { name: 'Copy link' }))

    await expect(navigator.clipboard.readText()).resolves.toBe('https://zoom.us/j/1')
  })
})

describe('CreateLessonDialog — Create Google Meet', () => {
  function captureCreate() {
    const sent: { body?: CreateLessonRequest } = {}
    server.use(
      http.post('/api/lessons', async ({ request }) => {
        sent.body = (await request.json()) as CreateLessonRequest
        return HttpResponse.json(lessonResponse(), { status: 201 })
      }),
    )
    return sent
  }

  it('fills the field with a fresh Google Meet link', async () => {
    const user = userEvent.setup()
    renderDialog()

    await chooseGoogleMeet(user)

    expect(await screen.findByText('abc-mnop-xyz')).toBeInTheDocument()
    expect(screen.getByLabelText('Meeting link')).toHaveValue(MEET)
  })

  it('focuses Copy once the link is created', async () => {
    const user = userEvent.setup()
    renderDialog()

    await chooseGoogleMeet(user)

    await waitFor(() => expect(screen.getByRole('button', { name: 'Copy link' })).toHaveFocus())
  })

  it('saves nothing until the tutor submits', async () => {
    const user = userEvent.setup()
    let created = 0
    server.use(
      http.post('/api/lessons', () => {
        created += 1
        return HttpResponse.json(lessonResponse(), { status: 201 })
      }),
    )
    renderDialog()

    await chooseGoogleMeet(user)
    await screen.findByText('abc-mnop-xyz')

    expect(created).toBe(0)
  })

  it('sends the tutor to settings without creating a link when Google Meet is off', async () => {
    const user = userEvent.setup()
    let requested = 0
    server.use(
      http.get('*/api/integrations', () =>
        HttpResponse.json([
          integrationResponse({ permissions: [{ permission: 'MEET', enabled: false }] }),
        ]),
      ),
      http.post('*/api/lessons/meetings', () => {
        requested += 1
        return HttpResponse.json(meetingResponse())
      }),
    )
    renderDialog()

    await user.click(screen.getByRole('button', { name: 'Generate a meeting' }))
    const item = await screen.findByRole('menuitem', { name: /Google Meet/ })
    await waitFor(() => expect(item).toHaveTextContent('Connect'))
    await user.click(item)

    expect(item).toHaveAttribute('href', '/settings/integrations')
    expect(requested).toBe(0)
  })

  it('keeps every entered value when Google Meet fails', async () => {
    const user = userEvent.setup()
    server.use(
      http.post('*/api/lessons/meetings', () =>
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
    await chooseGoogleMeet(user)

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Google Meet did not create a link. Try again.'),
    )
    expect(screen.getByLabelText('Title')).toHaveValue('Past simple')
    expect(screen.getByLabelText('Meeting link')).toHaveValue('')
  })

  it.each([
    [409, 'Turn on Google Meet in Settings → Integrations, then try again.'],
    [429, 'Too many new links in a row. Try again later.'],
  ])('explains a %i from Google Meet', async (status, message) => {
    const user = userEvent.setup()
    server.use(
      http.post('*/api/lessons/meetings', () =>
        HttpResponse.json(
          { status, message: 'nope', timestamp: '2026-10-13T10:00:00Z' },
          { status },
        ),
      ),
    )
    renderDialog()

    await chooseGoogleMeet(user)

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message))
  })

  it('sends the Meet space along with the generated link', async () => {
    const user = userEvent.setup()
    const sent = captureCreate()
    renderDialog()

    await chooseGoogleMeet(user)
    await screen.findByText('abc-mnop-xyz')
    await user.click(screen.getByRole('button', { name: 'Create lesson' }))

    await waitFor(() =>
      expect(sent.body).toMatchObject({
        meetingPlatform: 'GOOGLE_MEET',
        meetingId: 'spaces/jQCFfuBOdN5z',
      }),
    )
    expect(sent.body?.meetingUrl).toBe(MEET)
  })

  it('drops the Meet space once the tutor replaces the link', async () => {
    const user = userEvent.setup()
    const sent = captureCreate()
    renderDialog()

    await chooseGoogleMeet(user)
    await screen.findByText('abc-mnop-xyz')
    await user.click(screen.getByRole('button', { name: 'Remove link' }))
    await user.type(screen.getByLabelText('Meeting link'), 'https://zoom.us/j/1')
    await user.click(screen.getByRole('button', { name: 'Create lesson' }))

    await waitFor(() => expect(sent.body?.meetingUrl).toBe('https://zoom.us/j/1'))
    expect(sent.body?.meetingPlatform).toBeUndefined()
    expect(sent.body?.meetingId).toBeUndefined()
  })

  function gatedMeeting() {
    let release = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    server.use(
      http.post('*/api/lessons/meetings', async () => {
        await gate
        return HttpResponse.json(meetingResponse())
      }),
    )
    return release
  }

  it('blocks submitting while the link is being created', async () => {
    const user = userEvent.setup()
    const release = gatedMeeting()
    renderDialog()

    await chooseGoogleMeet(user)

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Create lesson' })).toBeDisabled(),
    )
    release()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create lesson' })).toBeEnabled())
  })

  it('drops a link that arrives after the dialog was closed', async () => {
    const user = userEvent.setup()
    const release = gatedMeeting()
    renderDialog()

    await chooseGoogleMeet(user)
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    release()
    await new Promise((resolve) => setTimeout(resolve, 200))

    expect(screen.getByLabelText('Meeting link')).toHaveValue('')
    expect(screen.queryByText('abc-mnop-xyz')).not.toBeInTheDocument()
  })

  it('starts the next lesson without the previous link or space', async () => {
    const user = userEvent.setup()
    const bodies: CreateLessonRequest[] = []
    server.use(
      http.post('/api/lessons', async ({ request }) => {
        bodies.push((await request.json()) as CreateLessonRequest)
        return HttpResponse.json(lessonResponse(), { status: 201 })
      }),
    )
    renderDialog()

    await chooseGoogleMeet(user)
    await screen.findByText('abc-mnop-xyz')
    await user.click(screen.getByRole('button', { name: 'Create lesson' }))
    await waitFor(() => expect(bodies).toHaveLength(1))
    await waitFor(() => expect(screen.getByLabelText('Meeting link')).toHaveValue(''))
    await user.click(screen.getByRole('button', { name: 'Create lesson' }))

    await waitFor(() => expect(bodies).toHaveLength(2))
    expect(bodies[1].meetingUrl).toBeUndefined()
    expect(bodies[1].meetingPlatform).toBeUndefined()
    expect(bodies[1].meetingId).toBeUndefined()
  })
})

describe('CreateLessonDialog — Create Zoom meeting', () => {
  const ZOOM = 'https://us05web.zoom.us/j/85746065432?pwd=abc'

  function zoomConnected(enabled = true) {
    server.use(
      http.get('*/api/integrations', () =>
        HttpResponse.json([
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

  async function chooseZoom(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole('button', { name: 'Generate a meeting' }))
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: /Zoom/ })).not.toHaveTextContent('Connect'),
    )
    await user.click(screen.getByRole('menuitem', { name: /Zoom/ }))
  }

  it('fills the field with a fresh Zoom link', async () => {
    const user = userEvent.setup()
    zoomConnected()
    renderDialog()

    await chooseZoom(user)

    expect(await screen.findByText('85746065432')).toBeInTheDocument()
    expect(screen.getByLabelText('Meeting link')).toHaveValue(ZOOM)
  })

  it('sends the Zoom meeting along with the generated link', async () => {
    const user = userEvent.setup()
    zoomConnected()
    const sent: { body?: CreateLessonRequest } = {}
    server.use(
      http.post('/api/lessons', async ({ request }) => {
        sent.body = (await request.json()) as CreateLessonRequest
        return HttpResponse.json(lessonResponse(), { status: 201 })
      }),
    )
    renderDialog()

    await chooseZoom(user)
    await screen.findByText('85746065432')
    await user.click(screen.getByRole('button', { name: 'Create lesson' }))

    await waitFor(() =>
      expect(sent.body).toMatchObject({
        meetingUrl: ZOOM,
        meetingPlatform: 'ZOOM',
        meetingId: '85746065432',
      }),
    )
  })

  it('sends the tutor to settings when Zoom meetings are off', async () => {
    const user = userEvent.setup()
    zoomConnected(false)
    renderDialog()

    await user.click(screen.getByRole('button', { name: 'Generate a meeting' }))
    const item = await screen.findByRole('menuitem', { name: /Zoom/ })

    await waitFor(() => expect(item).toHaveTextContent('Connect'))
    expect(item).toHaveAttribute('href', '/settings/integrations')
  })
})
