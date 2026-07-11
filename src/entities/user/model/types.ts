export type UserRole = 'TUTOR' | 'STUDENT'

export interface User {
  id: string
  email: string
  fullName: string
  role: UserRole
  phone?: string
  avatarUrl?: string
  bio?: string
  isActive: boolean
}
