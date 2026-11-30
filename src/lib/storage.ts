import { useCallback, useEffect, useState } from 'react'

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Bộ nhớ cục bộ có thể bị chặn; trang vẫn phải hoạt động.
  }
}

export function readString(key: string, fallback: string): string {
  try {
    return window.localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

export function writeString(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Bỏ qua nếu trình duyệt chặn lưu trữ.
  }
}

export function usePersistedState<T>(
  key: string,
  initial: T,
): [T, (value: T | ((previous: T) => T)) => void] {
  const [state, setState] = useState<T>(() => readJSON(key, initial))

  useEffect(() => {
    writeJSON(key, state)
  }, [key, state])

  const update = useCallback(
    (value: T | ((previous: T) => T)) => {
      setState((previous) =>
        typeof value === 'function'
          ? (value as (previous: T) => T)(previous)
          : value,
      )
    },
    [],
  )

  return [state, update]
}
