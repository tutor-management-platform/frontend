import { registerFormSchema } from './register-schema'

const valid = {
  fullName: 'Ann Tutor',
  email: 'ann@example.com',
  password: 'password123',
  confirmPassword: 'password123',
  role: 'TUTOR',
}

describe('registerFormSchema', () => {
  it('accepts a fully valid payload', () => {
    expect(registerFormSchema.safeParse(valid).success).toBe(true)
  })

  it('rejects an invalid email', () => {
    expect(registerFormSchema.safeParse({ ...valid, email: 'nope' }).success).toBe(false)
  })

  it('rejects a password shorter than 8 chars', () => {
    expect(
      registerFormSchema.safeParse({ ...valid, password: 'short', confirmPassword: 'short' })
        .success,
    ).toBe(false)
  })

  it('rejects a blank full name', () => {
    expect(registerFormSchema.safeParse({ ...valid, fullName: '' }).success).toBe(false)
  })

  it('constrains role to TUTOR | STUDENT', () => {
    expect(registerFormSchema.safeParse({ ...valid, role: 'ADMIN' }).success).toBe(false)
    expect(registerFormSchema.safeParse({ ...valid, role: 'STUDENT' }).success).toBe(true)
  })

  it('flags a confirm-password mismatch', () => {
    const result = registerFormSchema.safeParse({ ...valid, confirmPassword: 'different' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path.includes('confirmPassword'))).toBe(true)
    }
  })
})
