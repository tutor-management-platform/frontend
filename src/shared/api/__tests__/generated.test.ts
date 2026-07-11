import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import { login, zLoginRequest } from '@/shared/api'

describe('generated hey-api client', () => {
  it('routes SDK calls through the shared apiClient', async () => {
    let receivedBody: unknown
    server.use(
      http.post('*/api/auth/login', async ({ request }) => {
        receivedBody = await request.json()
        return new HttpResponse(null, { status: 200 })
      }),
    )

    // On success the client-axios core spreads the axios response (status at top level).
    const result = await login({
      body: { email: 'user@example.com', password: 'secret' },
    })

    expect(result.status).toBe(200)
    // SDK serialized the request body and hit the auth path via apiClient.
    expect(receivedBody).toEqual({ email: 'user@example.com', password: 'secret' })
  })

  it('exports Zod schemas for form validation', () => {
    expect(zLoginRequest.safeParse({ email: 'user@example.com', password: 'secret' }).success).toBe(
      true,
    )
  })
})
