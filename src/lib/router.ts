import { useEffect, useState } from 'react'

export type Route =
  | { name: 'home' }
  | { name: 'learn'; lessonId?: string }
  | { name: 'play' }
  | { name: 'online'; code?: string }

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
