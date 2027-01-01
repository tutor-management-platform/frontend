import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { toast } from 'sonner'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { queryKeys } from '@/shared/api'
import { toUser } from '@/entities/user'
import {
  UUID,
  homeworkResponse,
  pageResponse,
  userResponse,
  workspaceSummaryResponse,
} from '@/test/fixtures'
import { queryWrapper, testQueryClient } from '@/test/query-client'
import { CreateHomeworkDialog } from './create-homework-dialog'

function renderDialog(timezone = 'Europe/Warsaw') {
  const created: unknown[] = []
  server.use(
    http.get('*/api/v1/workspaces', () => dataResponse(pageResponse([workspaceSummaryResponse()]))),
    http.post('*/api/v1/homeworks', async ({ request }) => {
      created.push(await request.json())
      return dataResponse(homeworkResponse({ title: 'Past simple' }), { status: 201 })
    }),
  )
  const queryClient = testQueryClient()
  queryClient.setQueryData(queryKeys.session, toUser(userResponse({ timezone })))
  render(<CreateHomeworkDialog workspaceId={UUID.workspace} />, {
    wrapper: queryWrapper(queryClient),
  })
  return created
}

async function openDialog() {
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Assign homework' }))
  const dialog = await screen.findByRole('dialog')
  await user.type(within(dialog).getByLabelText('Title'), 'Past simple')
  return { user, dialog }
}

beforeEach(() => {
  vi.spyOn(toast, 'success').mockImplementation(() => 'id')
})

describe('CreateHomeworkDialog', () => {
  it('assigns homework due at the end of the picked day in the tutor zone and closes', async () => {
    const created = renderDialog()
    const { user, dialog } = await openDialog()

    await user.type(within(dialog).getByLabelText('Description'), 'Exercises 1-5')
    await user.type(within(dialog).getByLabelText('Due date'), '2026-11-20')
    expect(within(dialog).getByLabelText('Time')).toHaveValue('23:59')
    await user.click(within(dialog).getByRole('button', { name: 'Assign' }))

    await waitFor(() =>
      expect(created).toEqual([
        {
          title: 'Past simple',
          description: 'Exercises 1-5',
          workspaceId: UUID.workspace,
          status: 'TODO',
          dueDate: '2026-11-20T22:59:00.000Z',
        },
      ]),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(toast.success).toHaveBeenCalledWith('Past simple assigned')
  })

  it('reads a changed time on the wall clock of a tutor outside UTC', async () => {
    const created = renderDialog('America/New_York')
    const { user, dialog } = await openDialog()

    await user.type(within(dialog).getByLabelText('Due date'), '2026-11-20')
    const time = within(dialog).getByLabelText('Time')
    await user.clear(time)
    await user.type(time, '17:30')
    await user.click(within(dialog).getByRole('button', { name: 'Assign' }))

    await waitFor(() =>
      expect(created).toEqual([expect.objectContaining({ dueDate: '2026-11-20T22:30:00.000Z' })]),
    )
  })

  it('assigns homework without a due date when none is picked or it is removed', async () => {
    const created = renderDialog()
    const { user, dialog } = await openDialog()

    expect(within(dialog).getByLabelText('Time')).toBeDisabled()
    await user.type(within(dialog).getByLabelText('Due date'), '2026-11-20')
    await user.click(within(dialog).getByRole('button', { name: 'Remove the due date' }))
    expect(within(dialog).getByLabelText('Due date')).toHaveValue('')
    await user.click(within(dialog).getByRole('button', { name: 'Assign' }))

    await waitFor(() => expect(created).toHaveLength(1))
    expect(created[0]).not.toHaveProperty('dueDate')
  })

  it('does not assign homework with a date that the browser cannot read', async () => {
    const created = renderDialog()
    const { user, dialog } = await openDialog()

    // The browser reports '' for an impossible date such as 31.11 and marks it as bad input;
    // jsdom has no such state, so a custom validity stands in for it.
    within(dialog).getByLabelText<HTMLInputElement>('Due date').setCustomValidity('Bad date')
    await user.click(within(dialog).getByRole('button', { name: 'Assign' }))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(created).toEqual([])
  })

  it('refuses a time that the clock change skips', async () => {
    const created = renderDialog()
    const { user, dialog } = await openDialog()

    await user.type(within(dialog).getByLabelText('Due date'), '2027-03-28')
    const time = within(dialog).getByLabelText('Time')
    await user.clear(time)
    await user.type(time, '02:30')
    await user.click(within(dialog).getByRole('button', { name: 'Assign' }))

    expect(
      await within(dialog).findByText(
        'This time does not exist on that date (clocks jump forward).',
      ),
    ).toBeInTheDocument()
    expect(created).toEqual([])
  })

  it('asks for a title before assigning', async () => {
    const user = userEvent.setup()
    const created = renderDialog()

    await user.click(screen.getByRole('button', { name: 'Assign homework' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Assign' }))

    expect(await within(dialog).findByText('Give the homework a title')).toBeInTheDocument()
    expect(created).toEqual([])
  })
})
