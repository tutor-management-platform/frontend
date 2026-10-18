import { LanguagesIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/ui'

export function LanguageToggle() {
  const { i18n } = useTranslation()

  const toggleLanguage = () => {
    const nextLang = i18n.language === 'uk' ? 'en' : 'uk'
    void i18n.changeLanguage(nextLang)
    
    localStorage.setItem('i18nextLng', nextLang)
  }

  return (
    <Button variant="ghost" size="icon" onClick={toggleLanguage} className="rounded-full">
      <LanguagesIcon className="size-5" />
    </Button>
  )
}
