import { z } from 'zod'
import type { TFunction } from 'i18next'
import type { User } from '@/entities/user'
import { LANGUAGES, type LanguageCode } from '@/shared/config'
import type { UserUpdateRequest } from '@/shared/api'

// The runtime's IANA list plus the user's own zone, which may be an alias the
// runtime does not list (e.g. Europe/Kiev).
export function timezoneOptions(current: string): string[] {
  const zones = Intl.supportedValuesOf('timeZone')
  return zones.includes(current) ? zones : [current, ...zones]
}

const languageCodes = LANGUAGES.map((language) => language.code)

// Factory, not a constant: the messages reach the user as they are, so they
// are built with the active language's `t`. The phone check only catches a
// missing country code; the backend has the final word on the number.
export function profileFormSchema(t: TFunction, timezones: readonly string[]) {
  return z.object({
    fullName: z
      .string()
      .trim()
      .min(1, t('settings.profile.errors.fullNameRequired'))
      .max(150, t('settings.profile.errors.fullNameMax')),
    phoneNumber: z
      .string()
      .trim()
      .refine((value) => value === '' || /^\+[\d\s()-]{6,}$/.test(value), {
        message: t('settings.profile.errors.phoneInvalid'),
      }),
    bio: z.string().max(1000, t('settings.profile.errors.bioMax')),
    timezone: z.string().refine((value) => timezones.includes(value), {
      message: t('settings.profile.errors.timezoneInvalid'),
    }),
    locale: z.enum(languageCodes as [LanguageCode, ...LanguageCode[]]),
  })
}

export type ProfileFormValues = z.input<ReturnType<typeof profileFormSchema>>

// The stored locale may carry a region (uk-UA); the form picks its language.
export function profileFormValues(user: User): ProfileFormValues {
  const language = user.locale.split('-')[0].toLowerCase()
  const locale = languageCodes.find((code) => code === language) ?? 'en'
  return {
    fullName: user.fullName,
    phoneNumber: user.phone ?? '',
    bio: user.bio ?? '',
    timezone: user.timezone,
    locale,
  }
}

// Cleared optional fields go out as null so the backend clears them too. The
// locale goes out only when the user picked another language, so saving other
// fields neither drops a stored region nor switches the interface.
export function toUpdateRequest(
  values: ProfileFormValues,
  initial: ProfileFormValues,
): UserUpdateRequest {
  return {
    fullName: values.fullName.trim(),
    phoneNumber: values.phoneNumber.trim() || null,
    bio: values.bio.trim() || null,
    timezone: values.timezone,
    ...(values.locale !== initial.locale && { locale: values.locale }),
  }
}
