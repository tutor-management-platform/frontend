import { useRef, useState } from 'react'
import { ImageUpIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { User } from '@/entities/user'
import { initialsOf } from '@/shared/lib'
import { Avatar, AvatarFallback, AvatarImage, Button, FieldError, Spinner } from '@/shared/ui'
import { useRemoveAvatar, useUploadAvatar } from '../api/mutations'
import { AVATAR_MIME_TYPES, avatarFileProblem, type AvatarFileProblem } from '../model/limits'

export function AvatarPicker({ user }: { user: User }) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState<AvatarFileProblem>()
  const upload = useUploadAvatar()
  const remove = useRemoveAvatar()
  const busy = upload.isPending || remove.isPending

  const pick = (file: File | undefined) => {
    if (!file) return
    const found = avatarFileProblem(file)
    setProblem(found)
    if (found) return
    upload.mutate(file, { onSuccess: () => toast.success(t('settings.profile.avatar.uploaded')) })
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar className="size-16">
        {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
        <AvatarFallback className="text-lg">{initialsOf(user.fullName)}</AvatarFallback>
      </Avatar>

      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}>
            {upload.isPending ? <Spinner data-icon="inline-start" /> : <ImageUpIcon data-icon="inline-start" />}
            {t(user.avatarUrl ? 'settings.profile.avatar.replace' : 'settings.profile.avatar.upload')}
          </Button>
          {user.avatarUrl && (
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() =>
                remove.mutate(undefined, {
                  onSuccess: () => toast.success(t('settings.profile.avatar.removed')),
                })
              }
            >
              {remove.isPending && <Spinner data-icon="inline-start" />}
              {t('settings.profile.avatar.remove')}
            </Button>
          )}
        </div>
        {problem ? (
          <FieldError>{t(`settings.profile.avatar.errors.${problem}`)}</FieldError>
        ) : (
          <p className="text-xs text-muted-foreground">{t('settings.profile.avatar.hint')}</p>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        hidden
        accept={AVATAR_MIME_TYPES.join(',')}
        aria-label={t('settings.profile.avatar.upload')}
        onChange={(event) => {
          pick(event.target.files?.[0])
          event.target.value = ''
        }}
      />
    </div>
  )
}
