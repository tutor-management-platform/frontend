import { render, screen } from '@testing-library/react'
import { GoogleAuthButton } from './google-auth-button'

describe('GoogleAuthButton', () => {
  it('links to the backend Google authorization endpoint', () => {
    render(<GoogleAuthButton />)
    const link = screen.getByRole('button', { name: /continue with google/i })
    const href = link.getAttribute('href') ?? ''
    expect(href).toContain('/oauth2/authorization/google')
    expect(href).not.toContain('role=')
  })

  it('passes the selected role as a query param', () => {
    render(<GoogleAuthButton userRole="TUTOR" />)
    const link = screen.getByRole('button', { name: /continue with google/i })
    expect(link.getAttribute('href')).toContain('role=TUTOR')
  })
})
