import { useCallback, useEffect, useState } from 'react'
import { onlineLink } from './online'
import { readJSON, readString, writeJSON, writeString } from './storage'

export interface Friend {
  code: string
  name: string
  addedAt: number
}

export type AddFriendResult =
  | { ok: true; friend: Friend }
  | { ok: false; error: string }

const FRIENDS_KEY = 'covy.friends.v1'
const MY_CODE_KEY = 'covy.friend.code.v1'
const EVENT = 'covy:friends'
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const MAX_FRIENDS = 30

function randomPart(length: number): string {
  const values = new Uint32Array(length)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(values)
  } else {
    for (let index = 0; index < length; index += 1) {
      values[index] = Math.floor(Math.random() * 0xffffffff)
    }
  }
  return Array.from(values, (value) => ALPHABET[value % ALPHABET.length]).join('')
}

/** Mã kết bạn cá nhân, ổn định trên trình duyệt này. */
export function getMyFriendCode(): string {
  const existing = readString(MY_CODE_KEY, '')
  if (existing) return existing
  const code = `KD-${randomPart(4)}-${randomPart(4)}`
  writeString(MY_CODE_KEY, code)
  return code
}

export function normalizeFriendCode(input: string): string | null {
  const compact = input.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (compact.length < 6 || compact.length > 12) return null
  if (compact.startsWith('KD') && compact.length === 10) {
    return `KD-${compact.slice(2, 6)}-${compact.slice(6)}`
  }
  return compact
}

export function getFriends(): Friend[] {
  const value = readJSON<unknown>(FRIENDS_KEY, [])
  if (!Array.isArray(value)) return []
  const friends: Friend[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const candidate = item as Partial<Friend>
    if (typeof candidate.name !== 'string' || typeof candidate.code !== 'string') {
      continue
    }
    const name = candidate.name.trim().slice(0, 24)
    const code = normalizeFriendCode(candidate.code)
    if (!name || !code) continue
    friends.push({
      name,
      code,
      addedAt:
        typeof candidate.addedAt === 'number' ? candidate.addedAt : Date.now(),
    })
  }
  return friends.slice(0, MAX_FRIENDS)
}

function saveFriends(friends: Friend[]): void {
  writeJSON(FRIENDS_KEY, friends)
  window.dispatchEvent(new CustomEvent(EVENT))
}

export function addFriend(name: string, rawCode: string): AddFriendResult {
  const trimmedName = name.trim().slice(0, 24)
  if (!trimmedName) {
    return { ok: false, error: 'Nhập tên của bạn bè.' }
  }
  const code = normalizeFriendCode(rawCode)
  if (!code) {
    return { ok: false, error: 'Mã kết bạn không hợp lệ. Ví dụ: KD-7KQ2-M9XP.' }
  }
  const myCode = normalizeFriendCode(getMyFriendCode())
  if (code === myCode) {
    return { ok: false, error: 'Đây là mã của chính bạn.' }
  }
  const friends = getFriends()
  if (friends.some((friend) => friend.code === code)) {
    return { ok: false, error: 'Bạn đã có người này trong danh sách.' }
  }
  if (friends.length >= MAX_FRIENDS) {
    return { ok: false, error: `Danh sách đã đủ ${MAX_FRIENDS} người.` }
  }
  const friend: Friend = { name: trimmedName, code, addedAt: Date.now() }
  saveFriends([...friends, friend])
  return { ok: true, friend }
}

export function removeFriend(code: string): void {
  saveFriends(getFriends().filter((friend) => friend.code !== code))
}

export function renameFriend(code: string, newName: string): boolean {
  const trimmed = newName.trim().slice(0, 24)
  if (!trimmed) return false
  const next = getFriends().map((friend) =>
    friend.code === code ? { ...friend, name: trimmed } : friend,
  )
  saveFriends(next)
  return true
}

export function hasFriend(rawCode: string): boolean {
  const normalized = normalizeFriendCode(rawCode)
  if (!normalized) return false
  return getFriends().some((f) => f.code === normalized)
}

export function friendAddLink(myCode: string, displayName?: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const path = typeof window !== 'undefined' ? window.location.pathname : '/'
  const params = new URLSearchParams({ add: myCode })
  if (displayName?.trim()) params.set('fname', displayName.trim().slice(0, 24))
  return `${origin}${path}#/online?${params.toString()}`
}

export function useFriends() {
  const [friends, setFriends] = useState<Friend[]>(() => getFriends())
  const [myCode] = useState<string>(() => getMyFriendCode())

  useEffect(() => {
    const update = () => setFriends(getFriends())
    window.addEventListener(EVENT, update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener(EVENT, update)
      window.removeEventListener('storage', update)
    }
  }, [])

  const add = useCallback((name: string, code: string) => {
    const result = addFriend(name, code)
    if (result.ok) setFriends(getFriends())
    return result
  }, [])

  const remove = useCallback((code: string) => {
    removeFriend(code)
    setFriends(getFriends())
  }, [])

  const rename = useCallback((code: string, name: string) => {
    const ok = renameFriend(code, name)
    if (ok) setFriends(getFriends())
    return ok
  }, [])

  return { friends, myCode, add, remove, rename }
}

export function friendInviteText(friend: Friend, roomCode: string): string {
  return `${friend.name} ơi, vào chơi Kỳ Đạo với mình nhé! Mã phòng: ${roomCode} · ${onlineLink(roomCode)}`
}

export function genericInviteText(roomCode: string): string {
  return `Vào chơi Kỳ Đạo với mình nhé! Mã phòng: ${roomCode} · ${onlineLink(roomCode)}`
}
