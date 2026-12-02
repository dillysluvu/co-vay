import { useCallback, useEffect, useState } from 'react'
import { readJSON, writeJSON } from './storage'

const KEY = 'covy.game.progress.v1'
const EVENT = 'covy:game-progress'

type Store = Record<string, string[]>

function readStore(): Store {
  const value = readJSON<unknown>(KEY, {})
  if (!value || typeof value !== 'object') return {}
  const store: Store = {}
  for (const [game, lessons] of Object.entries(value)) {
    if (Array.isArray(lessons)) {
      store[game] = lessons.filter(
        (lesson): lesson is string => typeof lesson === 'string',
      )
    }
  }
  return store
}

export function getGameCompleted(game: string): string[] {
  return readStore()[game] ?? []
}

export function markGameLessonComplete(game: string, lessonId: string): void {
  const store = readStore()
  const current = new Set(store[game] ?? [])
  if (current.has(lessonId)) return
  current.add(lessonId)
  store[game] = [...current]
  writeJSON(KEY, store)
  window.dispatchEvent(new CustomEvent(EVENT))
}

export function useGameProgress(game: string) {
  const [completed, setCompleted] = useState<string[]>(() => getGameCompleted(game))

  useEffect(() => {
    const update = () => setCompleted(getGameCompleted(game))
    window.addEventListener(EVENT, update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener(EVENT, update)
      window.removeEventListener('storage', update)
    }
  }, [game])

  const complete = useCallback(
    (lessonId: string) => markGameLessonComplete(game, lessonId),
    [game],
  )

  const isComplete = useCallback(
    (lessonId: string) => completed.includes(lessonId),
    [completed],
  )

  return { completed, complete, isComplete }
}
