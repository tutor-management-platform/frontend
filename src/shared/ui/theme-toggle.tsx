import { useState } from 'react'
import { MoonIcon, SunIcon } from 'lucide-react'
import { Button } from '@/shared/ui'

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === 'undefined') return false
    const savedTheme = localStorage.getItem('theme')
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark')
      return true
    }
    return document.documentElement.classList.contains('dark')
  })

  const toggleTheme = () => {
    const root = document.documentElement
    root.classList.toggle('dark')
    const isNowDark = root.classList.contains('dark')
    setIsDark(isNowDark)
    localStorage.setItem('theme', isNowDark ? 'dark' : 'light')
  }

  return (
    <Button variant="ghost" size="icon" onClick={toggleTheme} className="rounded-full">
      {isDark ? <SunIcon className="size-5 text-yellow-500" /> : <MoonIcon className="size-5" />}
    </Button>
  )
}
