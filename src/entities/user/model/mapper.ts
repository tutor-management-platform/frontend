import type { UserResponse } from '@/shared/api'
import type { User, UserRole } from './types'

const USER_ROLES: readonly UserRole[] = ['TUTOR', 'STUDENT']

function isUserRole(value: string): value is UserRole {
  return (USER_ROLES as readonly string[]).includes(value)
}

// wire → domain boundary. If the backend contract drifts, the regenerated
// `UserResponse` changes and this function fails to compile — one place to fix,
// UI stays intact.
export function toUser(dto: UserResponse): User {
  const { id, email, fullName, role } = dto
  if (!id || !email || !fullName || !role) {
    throw new Error('toUser: UserResponse missing required fields (id, email, fullName, role)')
  }
  if (!isUserRole(role)) {
    throw new Error(`toUser: unknown role "${role}"`)
  }
  return {
    id,
    email,
    fullName,
    role,
    phone: dto.phone,
    avatarUrl: dto.avatarUrl,
    bio: dto.bio,
    isActive: dto.isActive ?? false,
  }
}
