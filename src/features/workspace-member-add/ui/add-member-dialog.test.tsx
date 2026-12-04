import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import { UUID, pageResponse, studentResponse, workspaceMemberResponse } from '@/test/fixtures'
import { AddMemberDialog } from './add-member-dialog'

const ann = studentResponse({
  id: UUID.otherRosterEntry,
  studentId: UUID.otherStudent,
  fullName: 'Ann Smith',
  email: 'ann@example.com',
})

function serveRoster() {
  server.use(
    http.get('*/api/students', () => HttpResponse.json(pageResponse([studentResponse(), ann]))),
  )
}

function captureMemberships() {
  const added: unknown[] = []
  server.use(
    http.post('*/api/workspaces/:workspaceId/students', async ({ request }) => {
      const body = (await request.json()) as { tutorStudentId: string }
      added.push(body.tutorStudentId)
      return HttpResponse.json(workspaceMemberResponse({ tutorStudentId: body.tutorStudentId }), {
        status: 201,
      })
    }),
  )
  return added
}

async function openDialog(memberIds: string[] = []) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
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

  it('filters the roster by name or email', async () => {
    serveRoster()
    await openDialog()
    await screen.findByText('Ann Smith')

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search by name or email' }), 'ann@')

    expect(screen.getByText('Ann Smith')).toBeInTheDocument()
    expect(screen.queryByText('Ivan Student')).toBeNull()
  })

  it('adds only students who are already on the roster', async () => {
    serveRoster()
    await openDialog()
    await screen.findByText('Ann Smith')

    expect(screen.queryByRole('textbox', { name: 'Add by email' })).not.toBeInTheDocument()
  })

  it('points to the invitations when the roster is empty', async () => {
    server.use(http.get('*/api/students', () => HttpResponse.json(pageResponse([]))))
    await openDialog()

    expect(
      await screen.findByText('Your roster is empty. Invite students on the Students page first.'),
    ).toBeInTheDocument()
  })
})
