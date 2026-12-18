import { render, screen } from '@testing-library/react'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { AuthLayout } from './auth-layout'

it('links the Lumen logo home on the brand panel and the mobile header', async () => {
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <AuthLayout brandPosition="left" quote="Quote" subtitle="Subtitle">
          <p>Form</p>
        </AuthLayout>
      ),
    }),
    history: createMemoryHistory(),
  })
  render(<RouterProvider router={router} />)

  const logos = await screen.findAllByRole('link', { name: 'Lumen' })
  expect(logos).toHaveLength(2)
  for (const logo of logos) expect(logo).toHaveAttribute('href', '/')
})
