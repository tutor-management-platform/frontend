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
  it('maps a connected integration', () => {
    expect(toIntegration(google)).toEqual({
      provider: 'GOOGLE',
      connected: true,
      accountEmail: 'ann@gmail.com',
      permissions: [{ permission: 'MEET', enabled: true }],
    })
  })

  it('maps a missing account email to undefined', () => {
    expect(toIntegration({ ...google, connected: false, accountEmail: null }).accountEmail).toBeUndefined()
  })
})

describe('allPermissionsEnabled', () => {
  it('is true when every permission is on', () => {
    expect(allPermissionsEnabled(toIntegration(google))).toBe(true)
  })

  it('is false when one permission is off', () => {
    const off = toIntegration({ ...google, permissions: [{ permission: 'MEET', enabled: false }] })
    expect(allPermissionsEnabled(off)).toBe(false)
  })
})
