import type { ComponentType } from 'react'
import { GoogleCalendarMark, GoogleMark, GoogleMeetMark, ZoomMark } from '@/shared/assets'
import type { IntegrationPermission, IntegrationProvider } from '../model/types'

type Mark = ComponentType<{ className?: string; label?: string }>

// The visual catalog. Both records are keyed by the generated API enums: when the
// backend adds a provider or a permission, the build fails until it gets a mark
// here and copy under `integrations.providers` / `integrations.permissions` in
// every locale (see use-integration-copy.ts). Nothing else in the UI changes.
const PROVIDER_MARKS: Record<IntegrationProvider, Mark> = {
  GOOGLE: GoogleMark,
  ZOOM: ZoomMark,
}

const PERMISSION_MARKS: Record<IntegrationPermission, Mark> = {
  MEET: GoogleMeetMark,
  CALENDAR: GoogleCalendarMark,
  ZOOM_MEETING: ZoomMark,
}

export function ProviderMark({
  provider,
  className,
}: {
  provider: IntegrationProvider
  className?: string
}) {
  const Mark = PROVIDER_MARKS[provider]
  return <Mark className={className} />
}

export function PermissionMark({
  permission,
  className,
}: {
  permission: IntegrationPermission
  className?: string
}) {
  const Mark = PERMISSION_MARKS[permission]
  return <Mark className={className} />
}
