import { useEffect, useRef } from 'react'

export function useUndoShortcut(onUndo: () => void): void {
  const ref = useRef(onUndo)
  ref.current = onUndo

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (document.querySelector('dialog[open]')) return

      if (event.key.toLowerCase() === 'u') {
        event.preventDefault()
        ref.current()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
