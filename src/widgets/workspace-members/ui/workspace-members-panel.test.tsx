import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { UUID, workspaceMemberResponse } from '@/test/fixtures'
import { WorkspaceMembersPanel } from './workspace-members-panel'
import { queryWrapper, testQueryClient } from '@/test/query-client'

function renderPanel() {
  const queryClient = testQueryClient()
  const wrapper = queryWrapper(queryClient)
  render(<WorkspaceMembersPanel workspaceId={UUID.workspace} archived={false} />, { wrapper })
}

function serveMembers(response: HttpResponse<string> | ReturnType<typeof HttpResponse.json>) {
  server.use(http.get('*/api/v1/workspaces/:workspaceId/students', () => response))
}

describe('WorkspaceMembersPanel', () => {
  it('lists the students with their email', async () => {
    serveMembers(dataResponse([workspaceMemberResponse()]))
    renderPanel()

    expect(await screen.findByText('Ivan Student')).toBeInTheDocument()
    expect(screen.getByText('ivan@example.com')).toBeInTheDocument()
    expect(screen.getByText('1 student')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove Ivan Student' })).toBeInTheDocument()
  })

  it('invites the tutor to add students to an empty workspace', async () => {
    serveMembers(dataResponse([]))
    renderPanel()

    expect(await screen.findByText('No students yet')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Add student' })).toHaveLength(2)
  })

  it('offers a retry when the students do not load', async () => {
    serveMembers(new HttpResponse(null, { status: 500 }))
    renderPanel()

    expect(await screen.findByText('Could not load the students')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})
