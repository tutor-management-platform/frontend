import { registerFormSchema } from './register-schema'

const valid = {
  fullName: 'Ann Tutor',
  email: 'ann@example.com',
  password: 'password123',
  confirmPassword: 'password123',
  role: 'TUTOR',
}

describe('registerFormSchema', () => {
  it('asks for at least 8 characters of password', () => {
    expect(
      registerFormSchema.safeParse({ ...valid, password: 'short', confirmPassword: 'short' })
        .success,
    ).toBe(false)
  })

  it('reports a confirm-password mismatch on the confirm field', () => {
    const result = registerFormSchema.safeParse({ ...valid, confirmPassword: 'different' })

    expect(result.error?.issues.map((issue) => issue.path)).toEqual([['confirmPassword']])
  })
})
