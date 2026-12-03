import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import mqtt from 'mqtt'
import {
  ONLINE_BROKER_HIVE,
  friendInviteTopic,
  friendPresenceTopic,
  type LobbyRoomListing,
  type OnlineGameKind,
} from '../lib/online'
import { getMyFriendCode, type Friend } from '../lib/friends'

export interface FriendPresence {
  online: boolean
  name?: string
  roomCode?: string | null
  gameKind?: OnlineGameKind | null
  ts: number
}

export interface DirectInvite {
  id: string
  fromCode: string
  fromName: string
  roomCode: string
  gameKind: OnlineGameKind
  ts: number
}

interface UseSocialNetworkOptions {
  enabled: boolean
  displayName: string
  friends: Friend[]
  activeRoomCode?: string | null
  activeGameKind?: OnlineGameKind | null
  subscribeLobby?: boolean
}

const LOBBY_TTL_MS = 120_000
const PRESENCE_TTL_MS = 45_000

export function useSocialNetwork({
  enabled,
  displayName,
  friends,
  activeRoomCode = null,
  activeGameKind = null,
  subscribeLobby = false,
}: UseSocialNetworkOptions) {
  const myCode = useMemo(() => getMyFriendCode(), [])
  const [connected, setConnected] = useState(false)
  const [lobbyRooms, setLobbyRooms] = useState<LobbyRoomListing[]>([])
  const [presenceMap, setPresenceMap] = useState<Record<string, FriendPresence>>({})
  const [incomingInvites, setIncomingInvites] = useState<DirectInvite[]>([])

  const clientRef = useRef<mqtt.MqttClient | null>(null)
  const lobbyMapRef = useRef<Map<string, LobbyRoomListing>>(new Map())
  const friendCodesKey = useMemo(
    () => friends.map((f) => f.code).sort().join(','),
    [friends],
  )

  const publishSelfPresence = useCallback(
    (online: boolean) => {
      const client = clientRef.current
      if (!client || !client.connected) return
      const payload: FriendPresence = {
        online,
        name: displayName.trim() || 'Kỳ thủ',
        roomCode: activeRoomCode,
        gameKind: activeGameKind,
        ts: Date.now(),
      }
      client.publish(friendPresenceTopic(myCode), JSON.stringify(payload), {
        qos: 0,
        retain: true,
      })
    },
    [myCode, displayName, activeRoomCode, activeGameKind],
  )

  useEffect(() => {
    if (!enabled) {
      setConnected(false)
      return
    }

    let cancelled = false
    const client = mqtt.connect(ONLINE_BROKER_HIVE, {
      clientId: `covy-soc-${myCode.replace(/[^A-Z0-9]/g, '')}-${Math.random().toString(36).slice(2, 6)}`,
      clean: true,
      keepalive: 30,
      reconnectPeriod: 3000,
      connectTimeout: 8000,
      protocolVersion: 4,
      will: {
        topic: friendPresenceTopic(myCode),
        payload: JSON.stringify({ online: false, ts: Date.now() }),
        qos: 0,
        retain: true,
      },
    })
    clientRef.current = client

    const flushLobby = () => {
      const cutoff = Date.now() - LOBBY_TTL_MS
      const fresh: LobbyRoomListing[] = []
      for (const [key, item] of lobbyMapRef.current.entries()) {
        if (item.updatedAt >= cutoff) fresh.push(item)
        else lobbyMapRef.current.delete(key)
      }
      fresh.sort((a, b) => b.createdAt - a.createdAt)
      setLobbyRooms(fresh)
    }

    client.on('connect', () => {
      if (cancelled) return
      setConnected(true)
      client.subscribe(friendInviteTopic(myCode), { qos: 1 })
      if (subscribeLobby) {
        client.subscribe('covy/v1/lobby/+', { qos: 0 })
      }
      const codes = friendCodesKey ? friendCodesKey.split(',') : []
      for (const code of codes) {
        client.subscribe(friendPresenceTopic(code), { qos: 0 })
      }
      publishSelfPresence(true)
    })

    client.on('message', (topic, payload) => {
      if (cancelled) return
      const text = payload.toString()

      if (topic.startsWith('covy/v1/lobby/')) {
        const roomCode = topic.slice('covy/v1/lobby/'.length)
        if (!text) {
          lobbyMapRef.current.delete(roomCode)
          flushLobby()
          return
        }
        try {
          const parsed = JSON.parse(text) as LobbyRoomListing
          if (parsed.v === 1 && parsed.code === roomCode) {
            lobbyMapRef.current.set(roomCode, parsed)
            flushLobby()
          }
        } catch {
          // ignore malformed
        }
        return
      }

      if (topic === friendInviteTopic(myCode)) {
        try {
          const invite = JSON.parse(text) as DirectInvite
          if (
            invite.id &&
            invite.roomCode &&
            invite.fromCode &&
            Date.now() - invite.ts < 90_000
          ) {
            setIncomingInvites((prev) => {
              if (prev.some((i) => i.id === invite.id)) return prev
              return [invite, ...prev].slice(0, 4)
            })
          }
        } catch {
          // ignore
        }
        return
      }

      if (topic.startsWith('covy/v1/u/') && topic.endsWith('/presence')) {
        const friendCode = topic.slice('covy/v1/u/'.length, -'/presence'.length)
        try {
          const parsed = JSON.parse(text) as FriendPresence
          setPresenceMap((prev) => ({ ...prev, [friendCode]: parsed }))
        } catch {
          // ignore
        }
      }
    })

    client.on('close', () => {
      if (!cancelled) setConnected(false)
    })

    const heartbeat = window.setInterval(() => {
      if (cancelled) return
      publishSelfPresence(true)
      flushLobby()
    }, 15_000)

    return () => {
      cancelled = true
      window.clearInterval(heartbeat)
      if (client.connected) {
        client.publish(
          friendPresenceTopic(myCode),
          JSON.stringify({ online: false, ts: Date.now() }),
          { qos: 0, retain: true },
        )
      }
      client.end(true)
      clientRef.current = null
      lobbyMapRef.current.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, myCode, subscribeLobby])

  // Subscribe newly added friends dynamically without reconnecting
  useEffect(() => {
    const client = clientRef.current
    if (!client || !client.connected || !friendCodesKey) return
    for (const code of friendCodesKey.split(',')) {
      client.subscribe(friendPresenceTopic(code), { qos: 0 })
    }
  }, [friendCodesKey, connected])

  // Refresh self presence whenever name or active room changes
  useEffect(() => {
    if (connected) publishSelfPresence(true)
  }, [connected, publishSelfPresence])

  const sendDirectInvite = useCallback(
    (targetFriendCode: string, roomCode: string, gameKind: OnlineGameKind): boolean => {
      const client = clientRef.current
      if (!client || !client.connected) return false
      const invite: DirectInvite = {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        fromCode: myCode,
        fromName: displayName.trim() || 'Kỳ thủ',
        roomCode,
        gameKind,
        ts: Date.now(),
      }
      client.publish(friendInviteTopic(targetFriendCode), JSON.stringify(invite), {
        qos: 1,
        retain: false,
      })
      return true
    },
    [myCode, displayName],
  )

  const dismissInvite = useCallback((id: string) => {
    setIncomingInvites((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const isFriendOnline = useCallback(
    (code: string): FriendPresence | null => {
      const entry = presenceMap[code]
      if (!entry || !entry.online) return null
      if (Date.now() - entry.ts > PRESENCE_TTL_MS) return null
      return entry
    },
    [presenceMap],
  )

  return {
    connected,
    lobbyRooms,
    presenceMap,
    incomingInvites,
    isFriendOnline,
    sendDirectInvite,
    dismissInvite,
  }
}
