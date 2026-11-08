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

async function submitEmail(email: string) {
  await userEvent.type(screen.getByRole('textbox', { name: 'Add by email' }), email)
  await userEvent.click(screen.getByRole('button', { name: 'Add' }))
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

  it('puts a new student on the roster first, then into the workspace', async () => {
    serveRoster()
    const added = captureMemberships()
    const emails: unknown[] = []
    server.use(
      http.post('*/api/students', async ({ request }) => {
        const body = (await request.json()) as { email: string }
        emails.push(body.email)
        return HttpResponse.json(
          studentResponse({ id: UUID.newWorkspace, email: body.email, fullName: 'Ola New' }),
          { status: 201 },
        )
      }),
    )
    await openDialog()
    await screen.findByText('Ann Smith')

    await submitEmail('ola@example.com')

    await waitFor(() => expect(added).toEqual([UUID.newWorkspace]))
    expect(emails).toEqual(['ola@example.com'])
    expect(screen.getByRole('textbox', { name: 'Add by email' })).toHaveValue('')
  })

  it('adds a roster student typed by email without asking for the roster again', async () => {
    serveRoster()
    const added = captureMemberships()
    let rosterCalls = 0
    server.use(
      http.post('*/api/students', () => {
        rosterCalls += 1
        return new HttpResponse(null, { status: 500 })
      }),
    )
    await openDialog()
    await screen.findByText('Ann Smith')

    await submitEmail('ANN@example.com')

    await waitFor(() => expect(added).toEqual([UUID.otherRosterEntry]))
    expect(rosterCalls).toBe(0)
  })

  it.each([
    [404, 'User not found: nobody@example.com', 'No Lumen account uses this email.'],
    [400, 'User is not a student', 'This account belongs to a tutor, not a student.'],
  ])('explains a %i from the roster in plain words', async (status, message, shown) => {
    serveRoster()
    const added = captureMemberships()
    server.use(http.post('*/api/students', () => HttpResponse.json({ message }, { status })))
    await openDialog()
    await screen.findByText('Ann Smith')

    await submitEmail('nobody@example.com')

    expect(await screen.findByRole('alert')).toHaveTextContent(shown)
    expect(added).toEqual([])
  })

  it.each(['nobody', 'nobody@@example.com'])('rejects %s as an email', async (email) => {
    serveRoster()
    await openDialog()
    await screen.findByText('Ann Smith')

    await submitEmail(email)

    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a valid email.')
  })
})
