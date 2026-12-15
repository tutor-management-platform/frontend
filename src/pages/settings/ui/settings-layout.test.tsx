import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { UserResponse } from '@/shared/api'
import { routeTree } from '@/routeTree.gen'
import { userResponse } from '@/test/fixtures'
import { server } from '@/test/mocks/server'

function renderSettings(path: string, user: Partial<UserResponse> = {}) {
  server.use(http.get('*/api/users/me', () => HttpResponse.json(userResponse(user))))
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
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
  it('opens on the profile', async () => {
    const router = renderSettings('/settings')

    expect(await screen.findByRole('heading', { level: 1, name: 'Profile' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/settings/profile')
  })

  it('leads back to the overview', async () => {
    renderSettings('/settings/profile')

    expect(await screen.findByText('Back', { selector: 'a' })).toHaveAttribute('href', '/')
  })

  it('groups a tutor’s sections under Account and Workspace', async () => {
    renderSettings('/settings/profile')
    const nav = await sectionNav()

    expect(nav.getByRole('list', { name: 'Account' })).toBeInTheDocument()
    expect(nav.getByRole('list', { name: 'Workspace' })).toBeInTheDocument()
    expect(nav.getByRole('link', { name: 'Integrations' })).toHaveAttribute(
      'href',
      '/settings/integrations',
    )
    expect(nav.getByRole('link', { name: 'Profile' })).toHaveAttribute('aria-current', 'page')
  })

  it('shows a student only their account', async () => {
    renderSettings('/settings/profile', { role: 'STUDENT' })
    const nav = await sectionNav()

    expect(nav.getByRole('link', { name: 'Security' })).toBeInTheDocument()
    expect(nav.queryByRole('link', { name: 'Integrations' })).not.toBeInTheDocument()
    expect(nav.queryByRole('list', { name: 'Workspace' })).not.toBeInTheDocument()
  })

  it('sends a student away from integrations', async () => {
    const router = renderSettings('/settings/integrations', { role: 'STUDENT' })

    await waitFor(() => expect(router.state.location.pathname).toBe('/settings/profile'))
  })

  it('lets a tutor manage integrations', async () => {
    renderSettings('/settings/integrations')

    expect(await screen.findByRole('heading', { level: 1, name: 'Integrations' })).toBeInTheDocument()
    expect(await screen.findByText('Google')).toBeInTheDocument()
  })

  // Text queries on purpose: role and label queries over the whole app shell
  // are slow enough in jsdom to time the test out.
  it('offers a password change and the danger zone', async () => {
    renderSettings('/settings/security')

    expect(await screen.findByText('Current password')).toBeInTheDocument()
    expect(screen.getByText('Danger zone')).toBeInTheDocument()
    expect(screen.getByText('Deactivate account', { selector: 'button' })).toBeInTheDocument()
  })

  it('tells a Google-only user there is no password to change', async () => {
    renderSettings('/settings/security', { hasPassword: false })

    expect(await screen.findByText('You sign in with Google')).toBeInTheDocument()
    expect(screen.queryByText('Current password')).not.toBeInTheDocument()
    expect(screen.getByText('Deactivate account', { selector: 'button' })).toBeInTheDocument()
  })

  it('drops Profile from the user menu', async () => {
    renderSettings('/settings/profile')

    await screen.findByText('Profile', { selector: 'h1' })
    await userEvent.click(screen.getByText('John Doe', { selector: 'button span' }))

    expect(await screen.findByText('Settings', { selector: '[role=menuitem]' })).toBeInTheDocument()
    expect(screen.queryByText('Profile', { selector: '[role=menuitem]' })).not.toBeInTheDocument()
  })
})
