import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { UUID, pageResponse, studentResponse, workspaceMemberResponse } from '@/test/fixtures'
import { AddMemberDialog } from './add-member-dialog'
import { queryWrapper, testQueryClient } from '@/test/query-client'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const ann = studentResponse({
  id: UUID.otherRosterEntry,
  studentId: UUID.otherStudent,
  fullName: 'Ann Smith',
  email: 'ann@example.com',
})

function serveRoster() {
  server.use(http.get('*/api/v1/students', () => dataResponse(pageResponse([studentResponse(), ann]))))
}

function captureMemberships() {
  const added: unknown[] = []
  server.use(
    http.post('*/api/v1/workspaces/:workspaceId/students', async ({ request }) => {
      const body = (await request.json()) as { tutorStudentId: string }
      added.push(body.tutorStudentId)
      return dataResponse(workspaceMemberResponse({ tutorStudentId: body.tutorStudentId }), {
        status: 201,
      })
    }),
  )
  return added
}

async function openDialog(memberIds: string[] = []) {
  const queryClient = testQueryClient()
  const wrapper = queryWrapper(queryClient)
  render(<AddMemberDialog workspaceId={UUID.workspace} memberIds={memberIds} />, { wrapper })
  await userEvent.click(screen.getByRole('button', { name: 'Add student' }))
  return screen.findByRole('dialog')
}

describe('AddMemberDialog', () => {
  it('marks the roster students who are already in the workspace', async () => {
    serveRoster()
    await openDialog([UUID.rosterEntry])

    const roster = await screen.findByRole('list', { name: 'Your roster' })
    const ivan = within(roster).getByText('Ivan Student').closest('li') as HTMLElement
    expect(within(ivan).getByRole('button', { name: 'Added' })).toBeDisabled()
    expect(within(roster).getByRole('button', { name: 'Add Ann Smith' })).toBeEnabled()
  })

  it('adds a student from the roster', async () => {
    serveRoster()
    const added = captureMemberships()
    await openDialog()

    await userEvent.click(await screen.findByRole('button', { name: 'Add Ann Smith' }))

    await waitFor(() => expect(added).toEqual([UUID.otherRosterEntry]))
  })

  it('says only that the student was not added when the request is refused', async () => {
    serveRoster()
    server.use(
      http.post(
        '*/api/v1/workspaces/:workspaceId/students',
        () => new HttpResponse(null, { status: 409 }),
      ),
    )
    await openDialog()

    await userEvent.click(await screen.findByRole('button', { name: 'Add Ann Smith' }))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledExactlyOnceWith(
        'The student could not be added. Try again.',
      ),
    )
  })

  it('filters the roster by name or email', async () => {
    serveRoster()
    await openDialog()
    await screen.findByText('Ann Smith')

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search by name or email' }), 'ann@')

    expect(screen.getByText('Ann Smith')).toBeInTheDocument()
    expect(screen.queryByText('Ivan Student')).toBeNull()
  })

  it('points to the invitations when the roster is empty', async () => {
    server.use(http.get('*/api/v1/students', () => dataResponse(pageResponse([]))))
    await openDialog()

    expect(
      await screen.findByText('Your roster is empty. Invite students on the Students page first.'),
    ).toBeInTheDocument()
  })
})
