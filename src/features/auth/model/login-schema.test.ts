import { loginFormSchema } from './login-schema'

describe('loginFormSchema', () => {
  it('accepts a valid email + password', () => {
    expect(loginFormSchema.safeParse({ email: 'ann@example.com', password: 'secret' }).success).toBe(
      true,
    )
  })

  it('rejects an invalid email', () => {
    expect(loginFormSchema.safeParse({ email: 'not-an-email', password: 'secret' }).success).toBe(
      false,
    )
  })

  it('rejects an empty email', () => {
    expect(loginFormSchema.safeParse({ email: '', password: 'secret' }).success).toBe(false)
  })

  it('rejects an empty password', () => {
    expect(loginFormSchema.safeParse({ email: 'ann@example.com', password: '' }).success).toBe(false)
  })
})
