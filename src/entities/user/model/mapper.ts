import type { UserResponse } from '@/shared/api'
import type { User } from './types'

// wire → domain boundary. If the backend contract drifts, the regenerated
// `UserResponse` changes and this function fails to compile — one place to fix,
// UI stays intact. The generated Zod response validator guarantees the shape,
// so this only maps the API's nullable fields to optional domain ones.
export function toUser(dto: UserResponse): User {
  return {
    id: dto.id,
    email: dto.email,
    fullName: dto.fullName,
    role: dto.role,
    phone: dto.phone ?? undefined,
    avatarUrl: dto.photoUrl ?? undefined,
    bio: dto.bio ?? undefined,
    timezone: dto.timezone,
    locale: dto.locale,
    isActive: dto.isActive,
    hasPassword: dto.hasPassword,
    createdAt: dto.createdAt,
  }
}
