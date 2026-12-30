import { useEffect, useState } from 'react'

const THEME_KEY = 'ems.theme'

// Цайвар, харанхуй горим. Эхний утгыг index.html дахь скрипт хуудас зурагдахаас өмнө тавьсан.
export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try {
      localStorage.setItem(THEME_KEY, next)
    } catch {
      // хадгалж чадахгүй бол зөвхөн энэ удаад солигдоно
    }
  }

  return { theme, toggleTheme }
}
