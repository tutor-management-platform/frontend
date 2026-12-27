import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import type { UserResponse } from '@/shared/api'
import { routeTree } from '@/routeTree.gen'
import { userResponse } from '@/test/fixtures'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { testQueryClient } from '@/test/query-client'

function renderSettings(path: string, user: Partial<UserResponse> = {}) {
  server.use(http.get('*/api/v1/users/me', () => dataResponse(userResponse(user))))
  const queryClient = testQueryClient()
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

async function sectionNav() {
  return within(await screen.findByRole('navigation', { name: 'Settings sections' }))
}

describe('settings', () => {
  it('opens a tutor on the profile with every section and a way back', async () => {
    const router = renderSettings('/settings')

    expect(await screen.findByRole('heading', { level: 1, name: 'Profile' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/settings/profile')
    expect(screen.getByText('Back', { selector: 'a' })).toHaveAttribute('href', '/')
    const nav = await sectionNav()
    expect(nav.getByRole('list', { name: 'Account' })).toBeInTheDocument()
    expect(nav.getByRole('list', { name: 'Workspace' })).toBeInTheDocument()
    expect(nav.getByRole('link', { name: 'Integrations' })).toHaveAttribute(
      'href',
      '/settings/integrations',
    )
    expect(nav.getByRole('link', { name: 'Profile' })).toHaveAttribute('aria-current', 'page')
  })

  it('drops Profile from the user menu', async () => {
    renderSettings('/settings/profile')

    await screen.findByRole('heading', { level: 1, name: 'Profile' })
    await userEvent.click(screen.getByText('John Doe', { selector: 'button span' }))

    expect(await screen.findByRole('menuitem', { name: 'Settings' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Profile' })).not.toBeInTheDocument()
  })

  it('keeps a student to their account', async () => {
    const router = renderSettings('/settings/integrations', { role: 'STUDENT' })

    await waitFor(() => expect(router.state.location.pathname).toBe('/settings/profile'))
    const nav = await sectionNav()
    expect(nav.getByRole('link', { name: 'Security' })).toBeInTheDocument()
    expect(nav.queryByRole('link', { name: 'Integrations' })).not.toBeInTheDocument()
    expect(nav.queryByRole('list', { name: 'Workspace' })).not.toBeInTheDocument()
  })

  it('lets a tutor manage integrations', async () => {
    renderSettings('/settings/integrations')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Integrations' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Google')).toBeInTheDocument()
  })

  it('offers a password change and the danger zone', async () => {
    renderSettings('/settings/security')

    expect(await screen.findByLabelText('Current password')).toBeInTheDocument()
    expect(screen.getByText('Danger zone')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Deactivate account' })).toBeInTheDocument()
  })

  it('tells a Google-only user there is no password to change', async () => {
    renderSettings('/settings/security', { hasPassword: false })

    expect(await screen.findByText('You sign in with Google')).toBeInTheDocument()
    expect(screen.queryByLabelText('Current password')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Deactivate account' })).toBeInTheDocument()
  })
})
