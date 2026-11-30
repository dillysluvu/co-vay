import { useCallback, useEffect, useState } from 'react'
import { readString, writeString } from './storage'

export type Theme = 'dark' | 'light'

const THEME_KEY = 'covy.theme.v1'

function systemTheme(): Theme {
  if (typeof window === 'undefined') return 'dark'
  return window.matchMedia('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark'
}

export function getInitialTheme(): Theme {
  const saved = readString(THEME_KEY, '')
  if (saved === 'dark' || saved === 'light') return saved
  return systemTheme()
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', theme === 'light' ? '#f7f3ea' : '#0f172a')
  }
}

export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)

  useEffect(() => {
    applyTheme(theme)
    writeString(THEME_KEY, theme)
  }, [theme])

  const toggle = useCallback(() => {
    setTheme((previous) => (previous === 'dark' ? 'light' : 'dark'))
  }, [])

  return [theme, toggle]
}
