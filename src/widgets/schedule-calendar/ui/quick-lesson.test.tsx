import { useState } from 'react'
import type { ComponentProps } from 'react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { LessonResponse } from '@/shared/api'
import {
  UUID,
  lessonResponse,
  lessonSeriesResponse,
  meetingResponse,
  mixedWorkspaces,
  pageResponse,
  userResponse,
} from '@/test/fixtures'
import { dataResponse, datesTaken } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { queryWrapper, testQueryClient } from '@/test/query-client'
import type { LessonDraft } from '../model/draft'
import { QuickLesson } from './quick-lesson'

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

// A Tuesday, on the wall clock of Warsaw.
const SLOT: LessonDraft = { date: '2026-09-01', time: '18:00', durationMinutes: 60, title: '' }
const MEET = meetingResponse().meetingUrl

const singleLesson = { title: 'Past simple', scheduledStart: '2026-09-01T16:00:00Z' }
const seriesLesson = { ...singleLesson, seriesId: UUID.series }

interface Sent {
  path: string
  body: unknown
  query: Record<string, string>
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-08-20T10:00:00Z') })
  Element.prototype.scrollIntoView = vi.fn()
  server.use(
    http.get('*/api/v1/users/me', () =>
      dataResponse(userResponse({ timezone: 'Europe/Warsaw', locale: 'en-GB' })),
    ),
    http.get('*/api/v1/workspaces', () => dataResponse(pageResponse([]))),
  )
})

// The calendar keeps the draft block; dragging it changes the open form.
function Calendar({ seed }: { seed: LessonDraft }) {
  const [open, setOpen] = useState(true)
  const [edit, setEdit] = useState<Partial<LessonDraft> | null>(null)
  const [seriesPending, setSeriesPending] = useState(false)
  return (
    <>
      <button type="button" data-lesson-draft="0" onClick={() => setEdit({ time: '19:00' })}>
        Drag to 19:00
      </button>
      <QuickLesson
        open={open}
        onOpenChange={setOpen}
        anchor={document.body}
        timezone="Europe/Warsaw"
        seed={seed}
        formKey={0}
        edit={edit}
        onDraftChange={() => {}}
        hidden={false}
        seriesPending={seriesPending}
        onSeriesPending={setSeriesPending}
        onOpenDetails={() => {}}
      />
    </>
  )
}

function renderNew(answer: (skipConflicts: boolean) => Response | Promise<Response> = created) {
  const sent: Sent[] = []
  server.use(
    http.post('*/api/v1/lessons', async ({ request }) => {
      sent.push(await sentBy(request))
      return dataResponse(lessonResponse(), { status: 201 })
    }),
    http.post('*/api/v1/lessons/series', async ({ request }) => {
      const { query, ...rest } = await sentBy(request)
      sent.push({ query, ...rest })
      return answer(query.skipConflicts === 'true')
    }),
  )
  render(<Calendar seed={SLOT} />, { wrapper: queryWrapper(testQueryClient()) })
  return sent
}

async function renderSaved(overrides: Partial<LessonResponse> = seriesLesson) {
  const sent: Sent[] = []
  server.use(
    http.get('*/api/v1/lessons/:lessonId', () => dataResponse(lessonResponse(overrides))),
    http.patch('*/api/v1/lessons/:lessonId', async ({ request }) => {
      sent.push(await sentBy(request))
      return dataResponse(lessonResponse(overrides))
    }),
  )
  render(<Calendar seed={{ ...SLOT, lessonId: UUID.lesson }} />, {
    wrapper: queryWrapper(testQueryClient()),
  })
  await screen.findByRole('button', { name: 'Save' })
  return sent
}

async function sentBy(request: Request): Promise<Sent> {
  const url = new URL(request.url)
  return {
    path: url.pathname,
    body: await request.json(),
    query: Object.fromEntries(url.searchParams),
  }
}

function created() {
  return dataResponse(lessonSeriesResponse({ remainingLessons: 13 }), { status: 201 })
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const title = () => screen.getByLabelText('Title')
const expectClosed = () => waitFor(() => expect(screen.queryByLabelText('Title')).toBeNull())

async function repeatWeekly() {
  await userEvent.click(button('Does not repeat'))
  await userEvent.click(await screen.findByRole('switch', { name: 'Repeat' }))
}

async function leaveRepeat() {
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('switch', { name: 'Repeat' })).toBeNull())
}

async function askScope() {
  await userEvent.type(title(), ' tense')
  await userEvent.click(button('Save'))
  return screen.findByRole('alertdialog')
}

describe('QuickLesson, a new lesson', () => {
  it('creates a single lesson with the same request as before', async () => {
    const sent = renderNew()

    await userEvent.type(await screen.findByLabelText('Title'), 'Past simple')
    await userEvent.click(button('Create'))

    await expectClosed()
    expect(sent).toEqual([
      {
        path: '/api/v1/lessons',
        query: {},
        body: {
          title: 'Past simple',
          scheduledStart: '2026-09-01T16:00:00.000Z',
          durationMinutes: 60,
        },
      },
    ])
  })

  it('creates a series with the chosen days, step and number of lessons', async () => {
    const sent = renderNew()

    await screen.findByLabelText('Title')
    await repeatWeekly()
    await userEvent.click(button('Thursday'))
    await userEvent.click(screen.getByRole('combobox', { name: 'How often' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Every 2 weeks' }))
    await userEvent.click(button('After some lessons'))
    await leaveRepeat()
    expect(button(/every 2 weeks/)).toHaveTextContent('Tue, Thu, every 2 weeks')
    await userEvent.click(button('Create lessons'))

    await expectClosed()
    expect(sent).toEqual([
      {
        path: '/api/v1/lessons/series',
        query: { skipConflicts: 'false' },
        body: {
          durationMinutes: 60,
          weekdays: ['TU', 'TH'],
          intervalWeeks: 2,
          startTime: '18:00',
          firstDate: '2026-09-01',
          lessonCount: 10,
        },
      },
    ])
  })

  it('says in the chip when the lesson repeats', async () => {
    renderNew()

    await screen.findByLabelText('Title')
    await repeatWeekly()
    expect(button('Create lessons')).toBeEnabled()
    expect(button(/every week/)).toHaveTextContent('Tue, every week')

    await userEvent.click(screen.getByRole('switch', { name: 'Repeat' }))
    expect(button('Does not repeat')).toBeInTheDocument()
    expect(button('Create')).toBeEnabled()
  })

  it('shows what is wrong with the repeat after its fields are closed', async () => {
    renderNew()

    await screen.findByLabelText('Title')
    await repeatWeekly()
    await userEvent.clear(screen.getByLabelText('Last day'))
    expect(screen.getByRole('alert')).toHaveTextContent('Pick the last day.')
    await leaveRepeat()

    expect(screen.getByRole('alert')).toHaveTextContent('Pick the last day.')
    expect(button('Create lessons')).toBeDisabled()
  })

  it('closes only the repeat fields on Escape and on a press in the form', async () => {
    renderNew()

    await screen.findByLabelText('Title')
    await repeatWeekly()
    await userEvent.tab()
    await userEvent.tab()
    expect(screen.getByRole('switch', { name: 'Repeat' })).toBeInTheDocument()
    await leaveRepeat()
    expect(title()).toBeInTheDocument()

    await userEvent.click(button(/every week/))
    await screen.findByRole('switch', { name: 'Repeat' })
    await userEvent.click(title())
    await waitFor(() => expect(screen.queryByRole('switch', { name: 'Repeat' })).toBeNull())
    expect(title()).toBeInTheDocument()
  })

  it('lists the taken dates and creates the lessons without them', async () => {
    const sent = renderNew((skipConflicts) =>
      skipConflicts ? created() : datesTaken('2026-09-08T16:00:00Z', '2026-09-15T16:00:00Z'),
    )

    await userEvent.type(await screen.findByLabelText('Title'), 'Past simple')
    await repeatWeekly()
    await leaveRepeat()
    await userEvent.click(button('Create lessons'))

    const conflicts = await screen.findByRole('alert')
    expect(conflicts).toHaveTextContent('2 dates are already taken')
    expect(within(conflicts).getAllByRole('listitem')[0]).toHaveTextContent('8 September, 18:00')
    expect(title()).toHaveValue('Past simple')

    await userEvent.click(button('Create without them'))

    await expectClosed()
    expect(sent.map(({ query }) => query.skipConflicts)).toEqual(['false', 'true'])
    expect(sent[1].body).toEqual(sent[0].body)
  })

  it('offers nothing to skip when no date is free', async () => {
    renderNew(() => datesTaken('2026-09-08T16:00:00Z'))

    await screen.findByLabelText('Title')
    await repeatWeekly()
    await leaveRepeat()
    await userEvent.click(button('Create lessons'))
    await userEvent.click(await screen.findByRole('button', { name: 'Create without them' }))

    expect(await screen.findByText(/No date is free/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Create without them' })).toBeNull()
  })

  it.each([
    ['typing', () => userEvent.type(title(), '!')],
    ['dragging the draft', () => fireEvent.click(button('Drag to 19:00'))],
  ])('forgets the taken dates after %s', async (_, change) => {
    renderNew(() => datesTaken('2026-09-08T16:00:00Z'))

    await screen.findByLabelText('Title')
    await repeatWeekly()
    await leaveRepeat()
    await userEvent.click(button('Create lessons'))
    await screen.findByRole('alert')
    await change()

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    expect(button('Create lessons')).toBeEnabled()
  })

  it('waits for the answer to a series before it can be closed', async () => {
    let release = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    renderNew(async () => {
      await gate
      return datesTaken('2026-09-08T16:00:00Z')
    })

    await screen.findByLabelText('Title')
    await repeatWeekly()
    await leaveRepeat()
    await userEvent.click(button('Create lessons'))
    await waitFor(() => expect(button(/Create lessons/)).toBeDisabled())
    await userEvent.keyboard('{Escape}')
    await userEvent.click(document.body)
    release()

    expect(await screen.findByRole('alert')).toHaveTextContent('1 date is already taken')
    await userEvent.keyboard('{Escape}')
    await expectClosed()
  })

  it('stays open with its values when the request fails', async () => {
    renderNew(() => HttpResponse.json({ message: 'Boom' }, { status: 500 }))

    await userEvent.type(await screen.findByLabelText('Title'), 'Past simple')
    await repeatWeekly()
    await leaveRepeat()
    await userEvent.click(button('Create lessons'))

    await waitFor(() => expect(button('Create lessons')).toBeEnabled())
    expect(title()).toHaveValue('Past simple')
  })
})

describe('QuickLesson, a saved lesson', () => {
  it('saves a lesson without a series at once', async () => {
    const sent = await renderSaved(singleLesson)

    expect(screen.queryByRole('button', { name: 'Does not repeat' })).toBeNull()
    await userEvent.type(title(), ' tense')
    await userEvent.click(button('Save'))

    await expectClosed()
    expect(sent).toEqual([
      { path: `/api/v1/lessons/${UUID.lesson}`, query: {}, body: { title: 'Past simple tense' } },
    ])
  })

  it('keeps the archived workspace of the lesson and offers no other archived one', async () => {
    server.use(http.get('*/api/v1/workspaces', () => dataResponse(pageResponse(mixedWorkspaces()))))
    await renderSaved({ ...singleLesson, workspaceId: UUID.otherWorkspace })

    await userEvent.click(await screen.findByRole('button', { name: 'Old physics' }))

    const choices = await screen.findAllByRole('menuitemradio')
    expect(choices.map((choice) => choice.textContent)).toEqual([
      'No workspace',
      'Math tutoring',
      'Old physics',
    ])
  })

  it.each([
    [/^Only this lesson/, 'this'],
    [/^This and following lessons/, 'following'],
  ])('asks which lessons of the series to change: %s', async (answer, scope) => {
    const sent = await renderSaved()

    const question = await askScope()
    expect(sent).toEqual([])
    await userEvent.click(within(question).getByRole('radio', { name: answer }))
    await userEvent.click(within(question).getByRole('button', { name: 'Save changes' }))

    await expectClosed()
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(sent).toEqual([
      {
        path: `/api/v1/lessons/${UUID.lesson}`,
        query: { scope, skipConflicts: 'false' },
        body: { title: 'Past simple tense' },
      },
    ])
  })

  it('asks about a draft that was moved before the form opened', async () => {
    const sent = await renderSaved({ ...seriesLesson, scheduledStart: '2026-09-01T15:00:00Z' })

    await userEvent.click(button('Save'))
    const question = await screen.findByRole('alertdialog')
    await userEvent.click(within(question).getByRole('button', { name: 'Save changes' }))

    await expectClosed()
    expect(sent[0].body).toEqual({ scheduledStart: '2026-09-01T16:00:00.000Z' })
  })

  it('closes without a question when nothing changed', async () => {
    const sent = await renderSaved()

    await userEvent.click(button('Save'))

    await expectClosed()
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(sent).toEqual([])
  })

  it.each([
    ['Cancel', () => userEvent.click(button('Cancel'))],
    ['Escape', () => userEvent.keyboard('{Escape}')],
    [
      'Escape before the focus has moved to the question',
      async () => fireEvent.keyDown(title(), { key: 'Escape' }),
    ],
    [
      'Escape after a press on the backdrop',
      async () => {
        const backdrop = document.querySelector('[data-slot="alert-dialog-overlay"]')
        await userEvent.click(backdrop as Element)
        expect(document.body).toHaveFocus()
        expect(screen.getByRole('alertdialog')).toBeInTheDocument()
        await userEvent.keyboard('{Escape}')
      },
    ],
  ])('returns to the form with its values on %s', async (_, leave) => {
    const sent = await renderSaved()

    await askScope()
    await leave()

    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(title()).toHaveValue('Past simple tense')
    expect(sent).toEqual([])

    await userEvent.click(button('Save'))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
  })

  it('keeps the form open while the question is answered with the keyboard', async () => {
    await renderSaved()

    const question = await askScope()
    for (let press = 0; press < 5; press++) {
      await userEvent.tab()
      await waitFor(() => expect(question).toContainElement(document.activeElement as HTMLElement))
    }

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(title()).toBeInTheDocument()
  })

  it('leaves a generated link of a series lesson in the form until Save', async () => {
    const sent = await renderSaved()

    await generateMeet()
    expect(await screen.findByDisplayValue(MEET)).toBeInTheDocument()
    await waitFor(() => expect(button('Save')).toBeEnabled())
    expect(sent).toEqual([])
    await userEvent.click(button('Save'))
    const question = await screen.findByRole('alertdialog')
    expect(sent).toEqual([])
    await userEvent.click(within(question).getByRole('button', { name: 'Save changes' }))

    await expectClosed()
    expect(sent).toEqual([
      expect.objectContaining({
        query: { scope: 'this', skipConflicts: 'false' },
        body: { meetingUrl: MEET },
      }),
    ])
  })

  it('saves a generated link of a lesson without a series at once', async () => {
    const sent = await renderSaved(singleLesson)

    await generateMeet()

    await waitFor(() =>
      expect(sent).toEqual([
        expect.objectContaining({ body: expect.objectContaining({ meetingUrl: MEET }) }),
      ]),
    )
    expect(title()).toBeInTheDocument()
  })
})

async function generateMeet() {
  await userEvent.click(button('Generate a meeting'))
  const item = await screen.findByRole('menuitem', { name: /Google Meet/ })
  await waitFor(() => expect(item).not.toHaveTextContent('Connect'))
  await userEvent.click(screen.getByRole('menuitem', { name: /Google Meet/ }))
}
