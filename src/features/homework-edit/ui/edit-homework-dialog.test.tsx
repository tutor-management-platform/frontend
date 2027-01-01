import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { queryKeys } from '@/shared/api'
import { toHomework } from '@/entities/homework'
import type { Homework } from '@/entities/homework'
import { toUser } from '@/entities/user'
import { server } from '@/test/mocks/server'
import { homeworkResponse, userResponse } from '@/test/fixtures'
import { queryWrapper, testQueryClient } from '@/test/query-client'
import { EditHomeworkDialog } from './edit-homework-dialog'

// 23:59 on 10 October in Warsaw, still summer time (UTC+2).
const STORED = '2026-10-10T21:59:00Z'

async function openDialog(dueDate: string | null = STORED) {
  const sent: Record<string, unknown>[] = []
  const saved: Homework[] = []
  server.use(
    http.patch('*/api/v1/homeworks/:homeworkId', async ({ request }) => {
      sent.push((await request.json()) as Record<string, unknown>)
      return new HttpResponse(null, { status: 204 })
    }),
  )
  const queryClient = testQueryClient()
  queryClient.setQueryData(queryKeys.session, toUser(userResponse({ timezone: 'Europe/Warsaw' })))
  render(
    <EditHomeworkDialog
      homework={toHomework(homeworkResponse({ dueDate }))}
      onSaved={(homework) => saved.push(homework)}
    />,
    { wrapper: queryWrapper(queryClient) },
  )
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Edit Grammar exercises' }))
  const dialog = await screen.findByRole('dialog')
  const save = () => user.click(within(dialog).getByRole('button', { name: 'Save changes' }))
  return { user, dialog, sent, saved, save }
}

beforeEach(() => {
  vi.spyOn(toast, 'success').mockImplementation(() => 'id')
})

describe('EditHomeworkDialog', () => {
  it('shows the stored deadline on the wall clock of the tutor', async () => {
    const { dialog } = await openDialog()

    expect(within(dialog).getByLabelText('Due date')).toHaveValue('2026-10-10')
    expect(within(dialog).getByLabelText('Time')).toHaveValue('23:59')
  })

  it('does not send the deadline when only the title changes', async () => {
    const { user, dialog, sent, saved, save } = await openDialog('2026-10-10T00:00:00Z')

    await user.type(within(dialog).getByLabelText('Title'), ' 2')
    await save()

    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toEqual({
      title: 'Grammar exercises 2',
      description: 'Exercises 1-5 on page 42.\nWrite the answers in the notebook.',
      status: 'TODO',
    })
    expect(saved[0].dueDate).toBe('2026-10-10T00:00:00Z')
  })

  it('moves the deadline to a new time on the wall clock of the tutor', async () => {
    const { user, dialog, sent, save } = await openDialog()

    const time = within(dialog).getByLabelText('Time')
    await user.clear(time)
    await user.type(time, '18:00')
    await save()

    await waitFor(() =>
      expect(sent).toEqual([expect.objectContaining({ dueDate: '2026-10-10T16:00:00.000Z' })]),
    )
  })

  it('keeps the chosen time while the date is typed again', async () => {
    // 17:30 on 31 October in Warsaw, winter time (UTC+1).
    const { user, dialog, sent, save } = await openDialog('2026-10-31T16:30:00Z')

    const date = within(dialog).getByLabelText('Due date')
    await user.clear(date)
    expect(within(dialog).getByLabelText('Time')).toHaveValue('17:30')
    await user.type(date, '2026-11-12')
    await save()

    await waitFor(() =>
      expect(sent).toEqual([expect.objectContaining({ dueDate: '2026-11-12T16:30:00.000Z' })]),
    )
  })

  it('does not save a date that the browser cannot read', async () => {
    const { user, dialog, sent, save } = await openDialog()

    // The browser reports '' for a half-typed or impossible date and marks the input as
    // bad input; jsdom has no such state, so a custom validity stands in for it.
    const date = within(dialog).getByLabelText<HTMLInputElement>('Due date')
    await user.clear(date)
    date.setCustomValidity('Please enter a valid date.')
    await save()

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(sent).toEqual([])
  })

  it('removes the deadline by sending null', async () => {
    const { user, dialog, sent, saved, save } = await openDialog()

    await user.click(within(dialog).getByRole('button', { name: 'Remove the due date' }))
    await save()

    await waitFor(() => expect(sent).toEqual([expect.objectContaining({ dueDate: null })]))
    expect(saved[0].dueDate).toBeUndefined()
  })
})
