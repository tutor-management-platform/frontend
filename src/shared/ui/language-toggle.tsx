import { LanguagesIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '@/shared/config'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/shared/ui'

export function LanguageToggle() {
  const { t, i18n } = useTranslation()

  // The language detector caches the choice in localStorage on change.
  const changeLanguage = (code: string) => {
    void i18n.changeLanguage(code)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            aria-label={t('common.language')}
          />
        }
      >
        <LanguagesIcon className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuRadioGroup
          value={i18n.resolvedLanguage ?? 'en'}
          onValueChange={changeLanguage}
        >
          {LANGUAGES.map((language) => (
            <DropdownMenuRadioItem key={language.code} value={language.code} lang={language.code}>
              {language.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
