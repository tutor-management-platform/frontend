import { render, screen } from '@testing-library/react'
import { GoogleAuthButton } from './google-auth-button'

describe('GoogleAuthButton', () => {
  it('links to the backend Google authorization endpoint', () => {
    render(<GoogleAuthButton />)
    const link = screen.getByRole('button', { name: /continue with google/i })
    const href = link.getAttribute('href') ?? ''
    expect(href).toContain('/api/auth/google')
    expect(href).not.toContain('role=')
  })
})
