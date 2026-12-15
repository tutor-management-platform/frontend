export type UserRole = 'TUTOR' | 'STUDENT'

export interface User {
  id: string
  email: string
  fullName: string
  role: UserRole
  phone?: string
  avatarUrl?: string
  bio?: string
  /** IANA zone (e.g. 'Europe/Warsaw') — drives all calendar time math. */
  timezone: string
  /** BCP-47 tag — language, time format and first day of week. Not a timezone. */
  locale: string
  isActive: boolean
  /** False for an account that signs in with Google only. */
  hasPassword: boolean
  /** ISO instant the account was created. */
  createdAt: string
}
