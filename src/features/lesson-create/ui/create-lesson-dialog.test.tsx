import type { ComponentProps } from 'react'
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
  server.use(http.get('/api/workspaces', () => HttpResponse.json(pageResponse([]))))
})

const MEET = 'https://meet.google.com/abc-mnop-xyz'

describe('CreateLessonDialog', () => {
  it('locks the workspace it was opened from and sends it', async () => {
    let body: CreateLessonRequest | undefined
    server.use(
      http.get('/api/workspaces', () =>
        HttpResponse.json(pageResponse([workspaceSummaryResponse()])),
      ),
      http.get('/api/workspaces/:workspaceId', () => HttpResponse.json(workspaceResponse())),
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

  it('submits 19:00 Warsaw as 17:00Z for an hour, without a price, and closes', async () => {
    let body: CreateLessonRequest | undefined
    server.use(
      http.post('/api/lessons', async ({ request }) => {
        body = (await request.json()) as CreateLessonRequest
        return HttpResponse.json(lessonResponse(), { status: 201 })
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
})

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
    http.post('/api/lessons', async ({ request }) => {
      bodies.push((await request.json()) as CreateLessonRequest)
      return HttpResponse.json(lessonResponse(), { status: 201 })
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
          http.get('*/api/integrations', () =>
            HttpResponse.json([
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
        http.post('*/api/lessons/meetings', () => {
          requested += 1
          return HttpResponse.json(meetingResponse())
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
      http.post('*/api/lessons/meetings', async () => {
        await gate
        served.count += 1
        return HttpResponse.json(meetingResponse())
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
