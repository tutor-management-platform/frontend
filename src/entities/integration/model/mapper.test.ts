import type { IntegrationResponse } from '@/shared/api'
import { toIntegration } from './mapper'
import { allPermissionsEnabled } from './types'

const google: IntegrationResponse = {
  provider: 'GOOGLE',
  connected: true,
  accountEmail: 'ann@gmail.com',
  permissions: [{ permission: 'MEET', enabled: true }],
}

describe('toIntegration', () => {
  it('maps a missing account email to undefined', () => {
    expect(
      toIntegration({ ...google, connected: false, accountEmail: null }).accountEmail,
    ).toBeUndefined()
  })
})

describe('allPermissionsEnabled', () => {
  it.each([
    [true, true],
    [false, false],
  ])('is %s when MEET is enabled=%s', (expected, enabled) => {
    const integration = toIntegration({ ...google, permissions: [{ permission: 'MEET', enabled }] })

    expect(allPermissionsEnabled(integration)).toBe(expected)
  })
})
