import { useEffect, useState } from 'react'

export type GameTab = 'choi' | 'hoc'

export type Route =
  | { name: 'home' }
  | { name: 'learn'; lessonId?: string }
  | { name: 'play' }
  | { name: 'online'; code?: string }
  | { name: 'games' }
  | { name: 'caro'; tab?: GameTab }
  | { name: 'chess'; tab?: GameTab }
  | { name: 'xiangqi'; tab?: GameTab }
  | { name: 'shogi'; tab?: GameTab }

function parseTab(value: string | undefined): GameTab | undefined {
  if (value === 'hoc') return 'hoc'
  if (value === 'choi') return 'choi'
  return undefined
}

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#/, '').split('?')[0]
  const parts = raw.split('/').filter(Boolean)

  if (parts.length === 0) return { name: 'home' }
  if (parts[0] === 'hoc') {
    return { name: 'learn', lessonId: parts[1] }
  }
  if (parts[0] === 'choi') {
    return { name: 'play' }
  }
  if (parts[0] === 'online') {
    return { name: 'online', code: parts[1] }
  }
  if (parts[0] === 'tro-choi') {
    return { name: 'games' }
  }
  if (parts[0] === 'caro') {
    return { name: 'caro', tab: parseTab(parts[1]) }
  }
  if (parts[0] === 'chess') {
    return { name: 'chess', tab: parseTab(parts[1]) }
  }
  if (parts[0] === 'xiangqi') {
    return { name: 'xiangqi', tab: parseTab(parts[1]) }
  }
  if (parts[0] === 'shogi') {
    return { name: 'shogi', tab: parseTab(parts[1]) }
  }
  return { name: 'home' }
}

export function navigate(path: string): void {
  const next = path.startsWith('#') ? path : `#${path}`
  if (window.location.hash === next) {
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    return
  }
  window.location.hash = next
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() =>
    parseHash(window.location.hash),
  )

  useEffect(() => {
    if (!window.location.hash) {
      window.history.replaceState(null, '', '#/')
    }

    const onChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return route
}
