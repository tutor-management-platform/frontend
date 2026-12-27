import { render, screen } from '@testing-library/react'
import { GoogleAuthButton } from './google-auth-button'

describe('GoogleAuthButton', () => {
  it('links to the backend Google authorization endpoint', () => {
    render(<GoogleAuthButton />)
    const link = screen.getByRole('button', { name: /continue with google/i })
    const href = link.getAttribute('href') ?? ''
    expect(href).toContain('/api/v1/auth/google')
    expect(href).not.toContain('role=')
  })
  it('asks the backend to sign up a student straight away', () => {
    render(<GoogleAuthButton signUpAs="STUDENT" />)
    const href = screen.getByRole('button', { name: /continue with google/i }).getAttribute('href')
    expect(new URL(href ?? '').searchParams.get('role')).toBe('STUDENT')
  })
})
