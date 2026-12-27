import type { ComponentProps } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import type { LessonResponse, UpdateLessonRequest } from '@/shared/api'
import { toLessonDetails } from '@/entities/lesson'
import { dataResponse, datesTaken } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { lessonResponse, userResponse, UUID } from '@/test/fixtures'
import { queryWrapper, testQueryClient } from '@/test/query-client'
import { SaveScopeDialog } from './save-scope-dialog'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    Link: ({
      to,
      search,
      children,
      ...rest
    }: { to: string; search: Record<string, string> } & ComponentProps<'a'>) => (
      <a href={`${to}?${new URLSearchParams(search)}`} {...rest}>
        {children}
      </a>
    ),
  }
})

const MOVED = { scheduledStart: '2026-09-01T18:00:00.000Z' }

const inSeries: Partial<LessonResponse> = {
  seriesId: UUID.series,
  scheduledStart: '2026-09-01T16:00:00Z',
}
const exception = { ...inSeries, isSeriesException: true }
const started = { ...inSeries, scheduledStart: '2026-08-18T16:00:00Z' }

function renderDialog(changes: UpdateLessonRequest, lesson = inSeries) {
  const onClose = vi.fn()
  const onSaved = vi.fn()
  render(
    <SaveScopeDialog
      lesson={toLessonDetails(lessonResponse(lesson))}
      changes={changes}
      timezone="Europe/Warsaw"
      onClose={onClose}
      onSaved={onSaved}
    />,
    { wrapper: queryWrapper(testQueryClient()) },
  )
  return { onClose, onSaved }
}

function capturePatches(answer: (url: URL) => Response = () => dataResponse(lessonResponse())) {
  const sent: { query: Record<string, string>; body: unknown }[] = []
  server.use(
    http.patch('*/api/v1/lessons/:lessonId', async ({ request }) => {
      const url = new URL(request.url)
      sent.push({ query: Object.fromEntries(url.searchParams), body: await request.json() })
      return answer(url)
    }),
  )
  return sent
}

const onlyThis = () => screen.getByRole('radio', { name: /^Only this lesson/ })
const following = () => screen.getByRole('radio', { name: /^This and following lessons/ })
const saveButton = () => screen.getByRole('button', { name: 'Save changes' })

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-08-20T10:00:00Z') })
  server.use(http.get('*/api/v1/users/me', () => dataResponse(userResponse({ locale: 'en' }))))
})

describe('SaveScopeDialog', () => {
  const withMeeting: UpdateLessonRequest = {
    title: 'Past perfect',
    meetingUrl: 'https://meet.google.com/abc-mnop-xyz',
    meetingPlatform: 'GOOGLE_MEET',
    meetingId: 'spaces/jQCFfuBOdN5z',
  }

  it('changes only this lesson by default', async () => {
    const sent = capturePatches()
    const { onSaved } = renderDialog(withMeeting)

    expect(onlyThis()).toBeChecked()
    await userEvent.click(saveButton())

    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce())
    expect(sent).toEqual([{ query: { scope: 'this', skipConflicts: 'false' }, body: withMeeting }])
    expect(toast.success).toHaveBeenCalledWith('Lesson updated')
  })

  it('changes the following lessons, picked with the keyboard, without the meeting', async () => {
    const sent = capturePatches()
    const { onSaved } = renderDialog(withMeeting)

    await waitFor(() => expect(onlyThis()).toHaveFocus())
    await userEvent.keyboard('{ArrowDown}')
    expect(following()).toBeChecked()
    await userEvent.click(saveButton())

    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce())
    expect(sent).toEqual([
      {
        query: { scope: 'following', skipConflicts: 'false' },
        body: { title: 'Past perfect', meetingUrl: 'https://meet.google.com/abc-mnop-xyz' },
      },
    ])
  })

  it.each([
    ['changed by hand', exception],
    ['that has started', started],
  ])('cannot move the others by a lesson %s', (_, lesson) => {
    renderDialog(MOVED, lesson)

    expect(following()).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByText(/its new time cannot move the others/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Change the time of the series' })).toHaveAttribute(
      'href',
      `/schedule/series?series=${UUID.series}`,
    )
  })

  it.each([
    ['a regular lesson moves', MOVED, inSeries],
    ['a lesson changed by hand keeps its time', { title: 'Past perfect' }, exception],
    ['a started lesson keeps its time', { title: 'Past perfect' }, started],
  ])('offers the following lessons when %s', (_, changes, lesson) => {
    renderDialog(changes, lesson)

    expect(following()).not.toHaveAttribute('aria-disabled', 'true')
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('lists the taken dates and saves without them', async () => {
    const sent = capturePatches((url) =>
      url.searchParams.get('skipConflicts') === 'true'
        ? dataResponse(lessonResponse())
        : datesTaken('2026-09-08T18:00:00Z'),
    )
    const { onSaved } = renderDialog(MOVED)

    await userEvent.click(following())
    await userEvent.click(saveButton())

    const conflicts = await screen.findByRole('alert')
    expect(within(conflicts).getByRole('listitem')).toHaveTextContent(/September 8.*8:00/)
    expect(toast.error).not.toHaveBeenCalled()
    expect(onSaved).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Save without them' }))

    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce())
    expect(sent).toEqual([
      { query: { scope: 'following', skipConflicts: 'false' }, body: MOVED },
      { query: { scope: 'following', skipConflicts: 'true' }, body: MOVED },
    ])
  })

  it('does not offer to save without the taken dates when no date is free', async () => {
    capturePatches(() => datesTaken('2026-09-08T18:00:00Z'))
    renderDialog(MOVED)

    await userEvent.click(following())
    await userEvent.click(saveButton())
    await userEvent.click(await screen.findByRole('button', { name: 'Save without them' }))

    expect(await screen.findByText(/No date is free/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save without them' })).not.toBeInTheDocument()
  })

  it('forgets the taken dates once the other lessons are chosen', async () => {
    capturePatches(() => datesTaken('2026-09-08T18:00:00Z'))
    renderDialog(MOVED)

    await userEvent.click(following())
    await userEvent.click(saveButton())
    await screen.findByRole('alert')
    expect(saveButton()).toBeDisabled()
    await userEvent.click(onlyThis())

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(saveButton()).toBeEnabled()
  })

  it('stays open when the save fails', async () => {
    capturePatches(() => HttpResponse.json({ message: 'Server is down' }, { status: 500 }))
    const { onSaved } = renderDialog(MOVED)

    await userEvent.click(saveButton())

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Server is down'))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('is over for a lesson that is already gone', async () => {
    capturePatches(() => HttpResponse.json({ message: 'Lesson not found' }, { status: 404 }))
    const { onSaved } = renderDialog(MOVED)

    await userEvent.click(saveButton())

    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce())
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('goes back without a request', async () => {
    const sent = capturePatches()
    const { onClose, onSaved } = renderDialog(MOVED)

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(onSaved).not.toHaveBeenCalled()
    expect(sent).toEqual([])
  })
})
