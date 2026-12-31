import type { ComponentProps } from 'react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import type { LessonSeriesResponse } from '@/shared/api'
import { queryKeys } from '@/shared/api'
import { toLessonSeries } from '@/entities/lesson-series'
import { toUser } from '@/entities/user'
import { dataResponse, datesTaken } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import {
  lessonSeriesResponse,
  mixedWorkspaces,
  pageResponse,
  userResponse,
  UUID,
  workspaceSummaryResponse,
} from '@/test/fixtures'
import { queryWrapper, testQueryClient } from '@/test/query-client'
import { EditLessonSeriesDialog } from './edit-lesson-series-dialog'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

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

const SERIES: Partial<LessonSeriesResponse> = {
  title: 'Past simple',
  description: 'Bring the workbook',
  meetingUrl: 'https://meet.example.com/abc',
  price: '150.00',
  currency: 'PLN',
}

async function openDialog(overrides: Partial<LessonSeriesResponse> = {}) {
  const queryClient = testQueryClient()
  queryClient.setQueryData(queryKeys.session, toUser(userResponse({ locale: 'en-GB' })))
  queryClient.setQueryData(queryKeys.lessons.series, [])
  queryClient.setQueryData(queryKeys.finance.balances, [])
  render(
    <EditLessonSeriesDialog
      series={toLessonSeries(lessonSeriesResponse({ ...SERIES, ...overrides }))}
      name="Past simple"
    />,
    { wrapper: queryWrapper(queryClient) },
  )
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Edit: Past simple' }))
  await screen.findByRole('dialog', { name: 'Edit series' })
  const isInvalidated = () =>
    [queryKeys.lessons.series, queryKeys.finance.balances].map(
      (key) => queryClient.getQueryState(key)?.isInvalidated,
    )
  return { user, isInvalidated }
}

interface Sent {
  body: unknown
  skipConflicts: string | null
}

/** Answers the requests in turn; the last answer repeats. */
function capturePatch(...answers: (() => Response)[]) {
  const sent: Sent[] = []
  server.use(
    http.patch('*/api/v1/lessons/series/:seriesId', async ({ request, params }) => {
      expect(params.seriesId).toBe(UUID.series)
      const answer = answers[Math.min(sent.length, answers.length - 1)]
      sent.push({
        body: await request.json(),
        skipConflicts: new URL(request.url).searchParams.get('skipConflicts'),
      })
      return answer?.() ?? dataResponse(lessonSeriesResponse())
    }),
  )
  return sent
}

const save = () => screen.getByRole('button', { name: 'Save changes' })
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-01T12:00:00Z'))
  // jsdom does not scroll.
  Element.prototype.scrollIntoView = vi.fn()
  server.use(
    http.get('*/api/v1/workspaces', () => dataResponse(pageResponse([workspaceSummaryResponse()]))),
  )
})

describe('EditLessonSeriesDialog', () => {
  it('keeps the archived workspace of the series and offers no other archived one', async () => {
    server.use(http.get('*/api/v1/workspaces', () => dataResponse(pageResponse(mixedWorkspaces()))))
    const { user } = await openDialog({ workspaceId: UUID.otherWorkspace })

    const field = screen.getByRole('combobox', { name: 'Workspace' })
    await waitFor(() => expect(field).toHaveTextContent('Old physics'))
    await user.click(field)

    const list = await screen.findByRole('listbox')
    expect(
      within(list)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['No workspace', 'Math tutoring', 'Old physics'])
  })

  it('opens with the values of the series and says which lessons a change is for', async () => {
    await openDialog({ workspaceId: UUID.workspace, durationMinutes: 75, intervalWeeks: 2 })

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('Lessons you changed by hand keep their own values.')
    expect(dialog).toHaveTextContent('Time is in Europe/Warsaw.')
    expect(screen.getByLabelText('Start time')).toHaveValue('18:00')
    expect(screen.getByLabelText('Duration')).toHaveTextContent('75 min')
    expect(screen.getByRole('button', { name: 'Tuesday' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Monday' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByLabelText('How often')).toHaveTextContent('Every 2 weeks')
    expect(screen.getByLabelText('Last day')).toHaveValue('2026-12-29')
    expect(screen.getByLabelText('Title')).toHaveValue('Past simple')
    await waitFor(() =>
      expect(screen.getByLabelText('Workspace')).toHaveTextContent('Math tutoring'),
    )
    expect(screen.getByLabelText('Description')).toHaveValue('Bring the workbook')
    expect(screen.getByLabelText('Meeting link')).toHaveValue('https://meet.example.com/abc')
    expect(screen.getByLabelText('Price')).toHaveValue(150)
    expect(screen.getByLabelText('Currency')).toHaveTextContent('PLN')
  })

  it('offers a length that is not among the usual ones', async () => {
    const { user } = await openDialog({ durationMinutes: 75 })

    await user.click(screen.getByLabelText('Duration'))

    const options = await screen.findAllByRole('option')
    expect(options.map((option) => option.textContent)).toEqual([
      '30 min',
      '45 min',
      '60 min',
      '75 min',
      '90 min',
      '120 min',
    ])
  })

  it('sends only the changed fields, null for the cleared ones, and refreshes the data', async () => {
    const sent = capturePatch()
    const { user, isInvalidated } = await openDialog()

    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '18:30' } })
    await user.clear(screen.getByLabelText('Description'))
    await user.clear(screen.getByLabelText('Price'))
    await user.click(save())

    await closed()
    expect(sent).toEqual([
      {
        body: { startTime: '18:30', description: null, price: null, currency: null },
        skipConflicts: 'false',
      },
    ])
    expect(toast.success).toHaveBeenCalledWith('Series updated')
    expect(isInvalidated()).toEqual([true, true])
  })

  it('sends the new days and the new last day', async () => {
    const sent = capturePatch()
    const { user } = await openDialog()

    await user.click(screen.getByRole('button', { name: 'Tuesday' }))
    await user.click(screen.getByRole('button', { name: 'Monday' }))
    fireEvent.change(screen.getByLabelText('Last day'), { target: { value: '2027-01-28' } })
    await user.click(save())

    await closed()
    expect(sent.map(({ body }) => body)).toEqual([
      { weekdays: ['MO', 'TH'], endDate: '2027-01-28' },
    ])
  })

  it('closes without a request when nothing changed, also after a day is pressed twice', async () => {
    const sent = capturePatch()
    const { user } = await openDialog({ weekdays: ['TH', 'TU'] })

    await user.click(screen.getByRole('button', { name: 'Friday' }))
    await user.click(screen.getByRole('button', { name: 'Friday' }))
    await user.click(save())

    await closed()
    expect(sent).toEqual([])
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('keeps a generated link in the form until Save and sends it without its meeting', async () => {
    const sent = capturePatch()
    const { user } = await openDialog({ meetingUrl: null })

    await user.click(screen.getByRole('button', { name: 'Generate a meeting' }))
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: /Google Meet/ })).not.toHaveTextContent(
        'Connect',
      ),
    )
    await user.click(screen.getByRole('menuitem', { name: /Google Meet/ }))
    const link = 'https://meet.google.com/abc-mnop-xyz'
    await waitFor(() => expect(screen.getByLabelText('Meeting link')).toHaveValue(link))
    expect(sent).toEqual([])
    await user.click(save())

    await closed()
    expect(sent.map(({ body }) => body)).toEqual([{ meetingUrl: link }])
  })

  it('needs a last day that is not before today', async () => {
    await openDialog()
    const lastDay = screen.getByLabelText('Last day')

    fireEvent.change(lastDay, { target: { value: '' } })
    expect(await screen.findByText('Pick the last day.')).toBeInTheDocument()
    expect(save()).toBeDisabled()

    fireEvent.change(lastDay, { target: { value: '2026-09-30' } })
    expect(await screen.findByText('Pick October 1 or a later day.')).toBeInTheDocument()

    fireEvent.change(lastDay, { target: { value: '2026-10-01' } })
    await waitFor(() => expect(save()).toBeEnabled())
  })

  it('lists the taken dates, keeps the values and saves without the dates on request', async () => {
    const sent = capturePatch(() => datesTaken('2026-10-06T17:00:00Z', '2026-10-08T17:00:00Z'))
    const { user } = await openDialog()
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '19:00' } })

    await user.click(save())

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('2 dates are already taken')
    // 17:00Z is 19:00 in Warsaw (CEST).
    expect(within(alert).getAllByRole('listitem').at(0)).toHaveTextContent(
      /Tue, October 6, 7:00\sPM/,
    )
    expect(screen.getByLabelText('Start time')).toHaveValue('19:00')
    expect(toast.error).not.toHaveBeenCalled()

    const saved = capturePatch()
    await user.click(within(alert).getByRole('button', { name: 'Save without them' }))

    await closed()
    expect(sent).toEqual([{ body: { startTime: '19:00' }, skipConflicts: 'false' }])
    expect(saved).toEqual([{ body: { startTime: '19:00' }, skipConflicts: 'true' }])
    expect(toast.success).toHaveBeenCalledWith('Series updated')
  })

  it('forgets the taken dates once a value changes', async () => {
    capturePatch(() => datesTaken('2026-10-06T17:00:00Z'))
    const { user } = await openDialog()
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '19:00' } })
    await user.click(save())
    await screen.findByText('1 date is already taken')

    await user.click(screen.getByRole('button', { name: 'Friday' }))

    expect(screen.queryByText('1 date is already taken')).not.toBeInTheDocument()
  })

  it('offers nothing to skip when no date is free', async () => {
    capturePatch(() => datesTaken('2026-10-06T17:00:00Z'))
    const { user } = await openDialog()
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '19:00' } })
    await user.click(save())

    await user.click(await screen.findByRole('button', { name: 'Save without them' }))

    expect(
      await screen.findByText('No date is free. Change the days or the time.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save without them' })).not.toBeInTheDocument()
  })

  it('stays open with the values when the API refuses the change', async () => {
    const message = 'A series lasts up to 52 weeks'
    capturePatch(() =>
      HttpResponse.json(
        { status: 400, message, timestamp: '2026-10-01T12:00:00Z' },
        { status: 400 },
      ),
    )
    const { user } = await openDialog()
    fireEvent.change(screen.getByLabelText('Last day'), { target: { value: '2028-10-01' } })

    await user.click(save())

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message))
    expect(screen.getByLabelText('Last day')).toHaveValue('2028-10-01')
    await waitFor(() => expect(save()).toBeEnabled())
  })

  it('closes and refreshes the list for a series that is already gone', async () => {
    capturePatch(() => new HttpResponse(null, { status: 404 }))
    const { user, isInvalidated } = await openDialog()
    await user.type(screen.getByLabelText('Title'), '!')

    await user.click(save())

    await closed()
    expect(isInvalidated()).toEqual([true, false])
  })
})
