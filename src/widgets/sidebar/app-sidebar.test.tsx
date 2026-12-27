import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { http } from 'msw'
import { SidebarProvider } from '@/shared/ui'
import { userResponse } from '@/test/fixtures'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { AppSidebar } from './app-sidebar'

it('announces the logo as Lumen', async () => {
  server.use(http.get('*/api/v1/users/me', () => dataResponse(userResponse())))
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <SidebarProvider>
          <AppSidebar />
        </SidebarProvider>
      ),
    }),
    history: createMemoryHistory(),
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )

  expect(await screen.findByRole('img', { name: 'Lumen' })).toBeInTheDocument()
})
