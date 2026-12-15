// Mirrors the backend's avatar rules, so a wrong file is turned away before
// any upload starts.
export const AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const

export const MAX_AVATAR_BYTES = 5 * 1024 * 1024

export type AvatarFileProblem = 'type' | 'size'

export function avatarFileProblem(file: File): AvatarFileProblem | undefined {
  if (!(AVATAR_MIME_TYPES as readonly string[]).includes(file.type)) return 'type'
  if (file.size > MAX_AVATAR_BYTES) return 'size'
  return undefined
}
