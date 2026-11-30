import { useCallback, useEffect, useState } from 'react'
import { readJSON, writeJSON } from './storage'
import { lessons } from './lessons'

const PROGRESS_KEY = 'covy.progress.v1'
const PROGRESS_EVENT = 'covy:progress'

export function getCompletedLessons(): string[] {
  const value = readJSON<unknown>(PROGRESS_KEY, [])
  if (!Array.isArray(value)) return []
  const known = new Set(lessons.map((lesson) => lesson.id))
  return value.filter(
    (item): item is string => typeof item === 'string' && known.has(item),
  )
}

export function markLessonComplete(id: string): string[] {
  const current = getCompletedLessons()
  if (!current.includes(id)) {
    const next = [...current, id]
    writeJSON(PROGRESS_KEY, next)
    window.dispatchEvent(new CustomEvent(PROGRESS_EVENT))
    return next
  }
  return current
}

export function firstIncompleteLesson(): string {
  const completed = new Set(getCompletedLessons())
  const next = lessons.find((lesson) => !completed.has(lesson.id))
  return next?.id ?? lessons[0]?.id ?? 'ban-co'
}

export function useProgress() {
  const [completed, setCompleted] = useState<string[]>(getCompletedLessons)

  useEffect(() => {
    const update = () => setCompleted(getCompletedLessons())
    window.addEventListener(PROGRESS_EVENT, update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener(PROGRESS_EVENT, update)
      window.removeEventListener('storage', update)
    }
  }, [])

  const complete = useCallback((id: string) => {
    setCompleted(markLessonComplete(id))
  }, [])

  const isComplete = useCallback(
    (id: string) => completed.includes(id),
    [completed],
  )

  return {
    completed,
    complete,
    isComplete,
    count: completed.length,
    total: lessons.length,
    firstIncomplete: firstIncompleteLesson(),
  }
}
