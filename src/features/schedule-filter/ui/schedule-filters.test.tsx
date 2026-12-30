import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { manyWorkspaces, requestedPage } from '@/test/fixtures'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { queryWrapper, testQueryClient } from '@/test/query-client'
import { ScheduleFilters } from './schedule-filters'

describe('ScheduleFilters', () => {
  it('offers every workspace when they take more than one request', async () => {
    const user = userEvent.setup()
    const workspaces = manyWorkspaces(101)
    const onWorkspaceChange = vi.fn()
    server.use(
      http.get('*/api/v1/workspaces', ({ request }) =>
        dataResponse(requestedPage(workspaces, request)),
      ),
    )
    render(<ScheduleFilters onWorkspaceChange={onWorkspaceChange} />, {
      wrapper: queryWrapper(testQueryClient()),
    })

    await user.click(screen.getByRole('combobox', { name: 'Workspace' }))
    await user.click(await screen.findByRole('option', { name: 'Workspace 101' }))

    expect(onWorkspaceChange).toHaveBeenCalledWith(workspaces[100].id)
  })
})
