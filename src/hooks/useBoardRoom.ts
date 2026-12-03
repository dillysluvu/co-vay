import { useCallback, useEffect, useRef, useState } from 'react'
import mqtt from 'mqtt'
import {
  applyBoardAction,
  boardFinished,
  boardKindForCode,
  createBoardSnapshot,
  turnActor,
  type BoardAction,
  type BoardKind,
} from '../lib/onlineBoard'
import {
  brokerForCode,
  createBoardRoom,
  hashKey,
  lobbyTopic,
  makeActionId,
  normalizeRoomCode,
  readRoomOptions,
  roomTopic,
  type BoardActionMessage,
  type BoardRoomState,
  type JoinMessage,
  type LobbyRoomListing,
  type PresenceMessage,
  type SignalMessage,
} from '../lib/online'
import { getMyFriendCode } from '../lib/friends'

export interface BoardRoomSignal {
  type: 'error' | 'info' | 'full' | 'joined' | 'rematch-request'
  message?: string
  ts: number
}

export interface BoardRoomApi {
  connection:
    | 'idle'
    | 'connecting'
    | 'connected'
    | 'reconnecting'
    | 'closed'
    | 'error'
  role: 'host' | 'guest' | 'spectator' | null
  room: BoardRoomState | null
  peerOnline: boolean
  pending: boolean
  error: string | null
  notice: string | null
  signal: BoardRoomSignal | null
  retry: () => void
  startGame: () => void
  play: (action: BoardAction) => void
  resign: () => void
  rematch: () => void
  requestRematch: () => void
  closeRoom: () => void
  leave: () => void
}

function getOrCreateClientId(): string {
  const key = 'covy.online.client.v1'
  let value = window.sessionStorage.getItem(key)
  if (!value) {
    value =
      Math.random().toString(36).slice(2, 10) +
      Math.random().toString(36).slice(2, 10)
    window.sessionStorage.setItem(key, value)
  }
  return value
}

export function useBoardRoom(
  code: string | null,
  name: string,
): BoardRoomApi {
  const normalizedCode = code ? normalizeRoomCode(code) : null
  const kind: BoardKind | null = normalizedCode
    ? boardKindForCode(normalizedCode)
    : null

  const [connection, setConnection] =
    useState<BoardRoomApi['connection']>('idle')
  const [role, setRole] = useState<BoardRoomApi['role']>(null)
  const [room, setRoom] = useState<BoardRoomState | null>(null)
  const [peerOnline, setPeerOnline] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [signal, setSignal] = useState<BoardRoomSignal | null>(null)
  const [retryToken, setRetryToken] = useState(0)

  const clientRef = useRef<mqtt.MqttClient | null>(null)
  const roomRef = useRef<BoardRoomState | null>(null)
  const roleRef = useRef<BoardRoomApi['role']>(null)
  const pendingRef = useRef(false)
  const seenActionsRef = useRef<Set<string>>(new Set())
  const peerLastSeenRef = useRef(0)
  const stateReceivedRef = useRef(false)
  const cancelledRef = useRef(false)
  const clientIdRef = useRef(getOrCreateClientId())

  const clientId = clientIdRef.current
  const stateTopic = normalizedCode ? roomTopic(normalizedCode, 'state') : ''
  const presenceTopic = normalizedCode
    ? roomTopic(normalizedCode, 'presence')
    : ''
  const joinTopic = normalizedCode ? roomTopic(normalizedCode, 'join') : ''
  const actionTopic = normalizedCode ? roomTopic(normalizedCode, 'action') : ''
  const signalTopic = normalizedCode ? roomTopic(normalizedCode, 'signal') : ''
  const pubLobbyTopic = normalizedCode ? lobbyTopic(normalizedCode) : ''

  const syncLobbyListing = useCallback(
    (next: BoardRoomState) => {
      const client = clientRef.current
      if (!client || !pubLobbyTopic) return
      if (next.isPublic && next.status === 'waiting' && !next.guestOnline) {
        const listing: LobbyRoomListing = {
          v: 1,
          code: next.code,
          kind: next.kind,
          hostName: next.hostName,
          hostFriendCode: next.hostFriendCode,
          createdAt: next.createdAt,
          updatedAt: Date.now(),
        }
        client.publish(pubLobbyTopic, JSON.stringify(listing), {
          qos: 0,
          retain: true,
        })
      } else if (next.isPublic) {
        client.publish(pubLobbyTopic, '', { qos: 0, retain: true })
      }
    },
    [pubLobbyTopic],
  )

  const publishState = useCallback(
    (next: BoardRoomState) => {
      const client = clientRef.current
      if (!client) return
      client.publish(stateTopic, JSON.stringify(next), {
        qos: 1,
        retain: true,
      })
      syncLobbyListing(next)
    },
    [stateTopic, syncLobbyListing],
  )

  const publishPresence = useCallback(
    (type: 'online' | 'offline' | 'ping') => {
      const client = clientRef.current
      if (!client) return
      const message: PresenceMessage = { type, id: clientId, ts: Date.now() }
      client.publish(presenceTopic, JSON.stringify(message), {
        qos: 1,
        retain: false,
      })
    },
    [clientId, presenceTopic],
  )

  const sendSignal = useCallback(
    (to: string, type: SignalMessage['type'], message?: string) => {
      const client = clientRef.current
      if (!client) return
      const payload: SignalMessage = { type, to, message, ts: Date.now() }
      client.publish(signalTopic, JSON.stringify(payload), {
        qos: 1,
        retain: false,
      })
    },
    [signalTopic],
  )

  const sendJoin = useCallback(
    (displayName: string) => {
      const client = clientRef.current
      if (!client) return
      const payload: JoinMessage = {
        type: 'join',
        from: clientId,
        name: displayName,
        friendCode: getMyFriendCode(),
        ts: Date.now(),
      }
      client.publish(joinTopic, JSON.stringify(payload), {
        qos: 1,
        retain: false,
      })
    },
    [clientId, joinTopic],
  )

  const publishAction = useCallback(
    (action: BoardAction) => {
      const client = clientRef.current
      if (!client) return
      const payload: BoardActionMessage = {
        type: 'board-action',
        id: makeActionId(),
        from: clientId,
        action,
        ts: Date.now(),
      }
      client.publish(actionTopic, JSON.stringify(payload), {
        qos: 1,
        retain: false,
      })
      pendingRef.current = true
      setPending(true)
      window.setTimeout(() => {
        if (!pendingRef.current) return
        pendingRef.current = false
        setPending(false)
        setNotice('Không nhận được phản hồi từ chủ phòng.')
      }, 4500)
    },
    [actionTopic, clientId],
  )

  const commitHostState = useCallback(
    (next: BoardRoomState) => {
      roomRef.current = next
      setRoom(next)
      publishState(next)
    },
    [publishState],
  )

  const applyHostAction = useCallback(
    (action: BoardAction, actor: 'host' | 'guest'): string | null => {
      const current = roomRef.current
      if (!current) return 'Phòng chưa sẵn sàng.'
      if (current.status !== 'playing') return 'Ván chưa bắt đầu.'
      const outcome = applyBoardAction(current.state, action, actor)
      if ('error' in outcome) return outcome.error
      const next: BoardRoomState = {
        ...current,
        state: outcome.state,
        status: boardFinished(outcome.state) ? 'finished' : 'playing',
        updatedAt: Date.now(),
        seq: current.seq + 1,
      }
      commitHostState(next)
      return null
    },
    [commitHostState],
  )

  const startGame = useCallback(() => {
    const current = roomRef.current
    if (roleRef.current !== 'host' || !current) return
    if (current.status !== 'waiting' || !current.guestOnline) return
    const next: BoardRoomState = {
      ...current,
      status: 'playing',
      updatedAt: Date.now(),
      seq: current.seq + 1,
    }
    commitHostState(next)
  }, [commitHostState])

  const play = useCallback(
    (action: BoardAction) => {
      const current = roomRef.current
      if (!current || current.status !== 'playing') return
      if (roleRef.current === 'host') {
        if (turnActor(current.state) !== 'host') return
        const errorMessage = applyHostAction(action, 'host')
        if (errorMessage) setNotice(errorMessage)
        return
      }
      if (roleRef.current === 'guest') {
        if (!peerOnline || turnActor(current.state) !== 'guest') return
        publishAction(action)
      }
    },
    [applyHostAction, peerOnline, publishAction],
  )

  const resign = useCallback(() => {
    const current = roomRef.current
    if (!current || current.status !== 'playing') return
    if (roleRef.current === 'host') {
      const errorMessage = applyHostAction({ kind: 'resign' }, 'host')
      if (errorMessage) setNotice(errorMessage)
      return
    }
    if (roleRef.current === 'guest') publishAction({ kind: 'resign' })
  }, [applyHostAction, publishAction])

  const rematch = useCallback(() => {
    const current = roomRef.current
    if (roleRef.current !== 'host' || !current || !kind) return
    const next: BoardRoomState = {
      ...current,
      state: createBoardSnapshot(kind),
      status: 'playing',
      updatedAt: Date.now(),
      seq: current.seq + 1,
    }
    commitHostState(next)
  }, [commitHostState, kind])

  const requestRematch = useCallback(() => {
    const current = roomRef.current
    if (!current) return
    if (roleRef.current === 'host') {
      rematch()
      return
    }
    if (roleRef.current === 'guest') {
      sendSignal(
        current.hostId,
        'rematch-request',
        `${current.guestName || 'Khách'} muốn tái đấu!`,
      )
      setNotice('Đã gửi yêu cầu tái đấu tới chủ phòng.')
    }
  }, [rematch, sendSignal])

  const closeRoom = useCallback(() => {
    const client = clientRef.current
    const current = roomRef.current
    if (roleRef.current === 'host' && client && current) {
      client.publish(stateTopic, '', { qos: 1, retain: true })
      if (pubLobbyTopic) {
        client.publish(pubLobbyTopic, '', { qos: 0, retain: true })
      }
      if (normalizedCode) {
        window.localStorage.removeItem(`covy.online.host.${normalizedCode}`)
        window.localStorage.removeItem(`covy.online.opts.${normalizedCode}`)
      }
    }
    if (client) client.end(true)
    clientRef.current = null
    roomRef.current = null
    roleRef.current = null
    setRole(null)
    setRoom(null)
    setConnection('closed')
  }, [normalizedCode, pubLobbyTopic, stateTopic])

  const leave = useCallback(() => {
    publishPresence('offline')
    const client = clientRef.current
    if (client) client.end(true)
    clientRef.current = null
    roomRef.current = null
    roleRef.current = null
    setRole(null)
    setRoom(null)
    setConnection('closed')
  }, [publishPresence])

  const retry = useCallback(() => {
    setRetryToken((value) => value + 1)
  }, [])

  useEffect(() => {
    if (!normalizedCode || !kind) {
      setConnection('idle')
      setRole(null)
      setRoom(null)
      setError(null)
      setNotice(null)
      setSignal(null)
      return
    }

    cancelledRef.current = false
    stateReceivedRef.current = false
    roleRef.current = null
    roomRef.current = null
    peerLastSeenRef.current = 0
    seenActionsRef.current = new Set()
    pendingRef.current = false
    setRole(null)
    setRoom(null)
    setPeerOnline(false)
    setPending(false)
    setError(null)
    setNotice(null)
    setSignal(null)
    setConnection('connecting')

    const hostKey = window.localStorage.getItem(
      `covy.online.host.${normalizedCode}`,
    )
    const hostKeyHash = hostKey ? hashKey(hostKey) : null

    const client = mqtt.connect(brokerForCode(normalizedCode), {
      clientId: `covy-${clientId}-${Math.random().toString(36).slice(2, 6)}`,
      clean: true,
      keepalive: 30,
      reconnectPeriod: 2000,
      connectTimeout: 8000,
      protocolVersion: 4,
      will: {
        topic: presenceTopic,
        payload: JSON.stringify({
          type: 'offline',
          id: clientId,
          ts: Date.now(),
        }),
        qos: 1,
        retain: false,
      },
    })
    clientRef.current = client

    const handleState = (payload: Buffer) => {
      const text = payload.toString()
      if (text === '') {
        roomRef.current = null
        setRoom(null)
        setError('Phòng đã đóng.')
        return
      }
      let parsed: BoardRoomState
      try {
        parsed = JSON.parse(text) as BoardRoomState
      } catch {
        return
      }
      if (
        parsed.v !== 1 ||
        parsed.code !== normalizedCode ||
        parsed.kind !== kind
      ) {
        return
      }

      const current = roomRef.current
      if (!current) {
        stateReceivedRef.current = true
        if (hostKeyHash && parsed.hostKeyHash === hostKeyHash) {
          roleRef.current = 'host'
          setRole('host')
          const claimed: BoardRoomState = {
            ...parsed,
            hostId: clientId,
            hostName: name.trim() || parsed.hostName,
            seq: parsed.seq + 1,
            updatedAt: Date.now(),
          }
          roomRef.current = claimed
          setRoom(claimed)
          setPeerOnline(Boolean(parsed.guestId && parsed.guestOnline))
          if (parsed.guestId && parsed.guestOnline) {
            peerLastSeenRef.current = Date.now()
          }
          publishState(claimed)
        } else {
          const nextRole: BoardRoomApi['role'] =
            parsed.guestId === clientId || parsed.guestId === null
              ? 'guest'
              : 'spectator'
          roleRef.current = nextRole
          setRole(nextRole)
          roomRef.current = parsed
          setRoom(parsed)
          if (nextRole === 'guest') {
            peerLastSeenRef.current = Date.now()
            setPeerOnline(true)
            sendJoin(name.trim() || 'Khách')
          }
        }
        return
      }

      if (
        parsed.seq <= current.seq &&
        parsed.updatedAt <= current.updatedAt
      ) {
        return
      }
      roomRef.current = parsed
      setRoom(parsed)
      if (roleRef.current === 'guest') {
        peerLastSeenRef.current = Date.now()
        setPeerOnline(true)
      }
      if (pendingRef.current) {
        pendingRef.current = false
        setPending(false)
      }
    }

    const handlePresence = (payload: Buffer) => {
      let parsed: PresenceMessage
      try {
        parsed = JSON.parse(payload.toString()) as PresenceMessage
      } catch {
        return
      }
      if (parsed.id === clientId) return
      const current = roomRef.current
      if (!current) return

      if (roleRef.current === 'host') {
        if (parsed.id !== current.guestId) return
        if (parsed.type === 'online' || parsed.type === 'ping') {
          peerLastSeenRef.current = Date.now()
          setPeerOnline(true)
          if (
            !current.guestOnline ||
            current.guestName !==
              (parsed as PresenceMessage & { name?: string }).name
          ) {
            const next: BoardRoomState = {
              ...current,
              guestName:
                (parsed as PresenceMessage & { name?: string }).name ||
                current.guestName,
              guestOnline: true,
              updatedAt: Date.now(),
              seq: current.seq + 1,
            }
            commitHostState(next)
          }
        } else if (parsed.type === 'offline') {
          setPeerOnline(false)
          if (current.guestOnline) {
            const next: BoardRoomState = {
              ...current,
              guestOnline: false,
              updatedAt: Date.now(),
              seq: current.seq + 1,
            }
            commitHostState(next)
          }
        }
        return
      }

      if (roleRef.current === 'guest' && parsed.id === current.hostId) {
        if (parsed.type === 'online' || parsed.type === 'ping') {
          peerLastSeenRef.current = Date.now()
          setPeerOnline(true)
        } else if (parsed.type === 'offline') {
          setPeerOnline(false)
          setNotice('Chủ phòng mất kết nối.')
        }
      }
    }

    const handleJoin = (payload: Buffer) => {
      if (roleRef.current !== 'host') return
      const current = roomRef.current
      if (!current) return
      let parsed: JoinMessage
      try {
        parsed = JSON.parse(payload.toString()) as JoinMessage
      } catch {
        return
      }
      if (parsed.type !== 'join') return
      const now = Date.now()

      if (current.guestId === parsed.from) {
        peerLastSeenRef.current = now
        setPeerOnline(true)
        const shouldAutoStart =
          current.status === 'waiting' && Boolean(current.autoStart)
        const next: BoardRoomState = {
          ...current,
          guestName: parsed.name || current.guestName,
          guestFriendCode: parsed.friendCode || current.guestFriendCode,
          guestOnline: true,
          status: shouldAutoStart ? 'playing' : current.status,
          updatedAt: now,
          seq: current.seq + 1,
        }
        commitHostState(next)
        sendSignal(parsed.from, 'joined', 'Đã vào phòng.')
        return
      }
      if (
        current.guestId === null ||
        (!current.guestOnline && current.status === 'waiting')
      ) {
        peerLastSeenRef.current = now
        setPeerOnline(true)
        const shouldAutoStart =
          current.status === 'waiting' && Boolean(current.autoStart)
        const next: BoardRoomState = {
          ...current,
          guestId: parsed.from,
          guestName: parsed.name,
          guestFriendCode: parsed.friendCode ?? null,
          guestOnline: true,
          status: shouldAutoStart ? 'playing' : current.status,
          updatedAt: now,
          seq: current.seq + 1,
        }
        commitHostState(next)
        sendSignal(
          parsed.from,
          'joined',
          shouldAutoStart ? 'Đã ghép trận! Ván đấu bắt đầu.' : 'Đã vào phòng.',
        )
        return
      }
      sendSignal(parsed.from, 'full', 'Phòng đã đủ người.')
    }

    const handleAction = (payload: Buffer) => {
      if (roleRef.current !== 'host') return
      const current = roomRef.current
      if (!current) return
      let parsed: BoardActionMessage
      try {
        parsed = JSON.parse(payload.toString()) as BoardActionMessage
      } catch {
        return
      }
      if (parsed.type !== 'board-action') return
      if (parsed.from !== current.guestId) return
      if (seenActionsRef.current.has(parsed.id)) return
      seenActionsRef.current.add(parsed.id)
      if (seenActionsRef.current.size > 300) {
        const trimmed = [...seenActionsRef.current].slice(-150)
        seenActionsRef.current = new Set(trimmed)
      }

      const errorMessage = applyHostAction(parsed.action, 'guest')
      if (errorMessage) sendSignal(parsed.from, 'error', errorMessage)
    }

    const handleSignal = (payload: Buffer) => {
      let parsed: SignalMessage
      try {
        parsed = JSON.parse(payload.toString()) as SignalMessage
      } catch {
        return
      }
      if (parsed.to !== clientId) return
      setSignal({ type: parsed.type, message: parsed.message, ts: parsed.ts })
    }

    client.on('connect', () => {
      if (cancelledRef.current) return
      setConnection('connected')
      setError(null)
      client.subscribe(stateTopic, { qos: 1 })
      client.subscribe(presenceTopic, { qos: 1 })
      client.subscribe(signalTopic, { qos: 1 })
      if (hostKeyHash) {
        client.subscribe(joinTopic, { qos: 1 })
        client.subscribe(actionTopic, { qos: 1 })
      }
      publishPresence('online')

      window.setTimeout(() => {
        if (cancelledRef.current || stateReceivedRef.current) return
        if (hostKeyHash) {
          const opts = readRoomOptions(normalizedCode)
          const created = createBoardRoom(
            normalizedCode,
            clientId,
            name.trim() || 'Chủ phòng',
            hostKeyHash,
            kind,
            {
              hostFriendCode: getMyFriendCode(),
              isPublic: opts.isPublic,
              autoStart: opts.autoStart,
            },
          )
          stateReceivedRef.current = true
          roleRef.current = 'host'
          setRole('host')
          roomRef.current = created
          setRoom(created)
          publishState(created)
        } else {
          setError('Không tìm thấy phòng. Kiểm tra lại mã phòng.')
        }
      }, 1600)
    })

    client.on('message', (topicReceived, payload) => {
      if (cancelledRef.current) return
      if (topicReceived === stateTopic) handleState(payload)
      else if (topicReceived === presenceTopic) handlePresence(payload)
      else if (topicReceived === joinTopic) handleJoin(payload)
      else if (topicReceived === actionTopic) handleAction(payload)
      else if (topicReceived === signalTopic) handleSignal(payload)
    })

    client.on('reconnect', () => {
      if (!cancelledRef.current) setConnection('reconnecting')
    })
    client.on('close', () => {
      if (!cancelledRef.current) setConnection('reconnecting')
    })
    client.on('offline', () => {
      if (!cancelledRef.current) setConnection('reconnecting')
    })
    client.on('error', (mqttError) => {
      if (cancelledRef.current) return
      console.error('MQTT error', mqttError)
      setError('Lỗi kết nối máy chủ. Vui lòng thử lại.')
      setConnection('error')
    })

    const heartbeat = window.setInterval(() => {
      if (cancelledRef.current) return
      publishPresence('ping')
      if (roleRef.current === 'host' && roomRef.current) {
        syncLobbyListing(roomRef.current)
      }
      const last = peerLastSeenRef.current
      if (last > 0 && Date.now() - last > 20000) {
        setPeerOnline(false)
        if (roleRef.current === 'guest') {
          setNotice('Chủ phòng mất kết nối.')
        }
      }
    }, 8000)

    return () => {
      cancelledRef.current = true
      window.clearInterval(heartbeat)
      if (roleRef.current === 'host' && pubLobbyTopic && roomRef.current?.isPublic) {
        client.publish(pubLobbyTopic, '', { qos: 0, retain: true })
      }
      publishPresence('offline')
      client.end(true)
      clientRef.current = null
    }
  }, [
    actionTopic,
    clientId,
    commitHostState,
    joinTopic,
    kind,
    name,
    normalizedCode,
    presenceTopic,
    publishPresence,
    publishState,
    retryToken,
    sendJoin,
    sendSignal,
    signalTopic,
    stateTopic,
    applyHostAction,
  ])

  return {
    connection,
    role,
    room,
    peerOnline,
    pending,
    error,
    notice,
    signal,
    retry,
    startGame,
    play,
    resign,
    rematch,
    requestRematch,
    closeRoom,
    leave,
  }
}
