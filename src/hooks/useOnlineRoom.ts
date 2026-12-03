import { useCallback, useEffect, useRef, useState } from 'react'
import mqtt from 'mqtt'
import {
  BLACK,
  WHITE,
  type GameState,
  createGame,
  finishScoring as finishScoringGame,
  passTurn,
  playMove,
  resign as resignGame,
  toggleDeadGroup,
} from '../lib/go'
import {
  type RoomState,
  type OnlineAction,
  type JoinMessage,
  type ActionMessage,
  type PresenceMessage,
  type SignalMessage,
  type LobbyRoomListing,
  applyMoveToRoom,
  brokerForCode,
  createEmptyRoom,
  hashKey,
  isMyTurn,
  lobbyTopic,
  makeActionId,
  normalizeRoomCode,
  readRoomOptions,
  rebuildGameSafe,
  roomTopic,
  toNetGame,
} from '../lib/online'
import { getMyFriendCode } from '../lib/friends'

export interface OnlineSignal {
  type: 'error' | 'info' | 'full' | 'joined' | 'rematch-request'
  message?: string
  ts: number
}

export interface OnlineRoomApi {
  connection: 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'closed' | 'error'
  role: 'host' | 'guest' | 'spectator' | null
  room: RoomState | null
  peerOnline: boolean
  pending: boolean
  error: string | null
  notice: string | null
  signal: OnlineSignal | null
  retry: () => void
  startGame: () => void
  play: (index: number) => void
  pass: () => void
  resign: () => void
  toggleDead: (index: number) => void
  finishScoring: () => void
  rematch: () => void
  requestRematch: () => void
  closeRoom: () => void
}

function getOrCreateClientId(): string {
  const key = 'covy.online.client.v1'
  let value = window.sessionStorage.getItem(key)
  if (!value) {
    value = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10)
    window.sessionStorage.setItem(key, value)
  }
  return value
}

export function useOnlineRoom(code: string | null, name: string): OnlineRoomApi {
  const normalizedCode = code ? normalizeRoomCode(code) : null

  const [connection, setConnection] = useState<OnlineRoomApi['connection']>('idle')
  const [role, setRole] = useState<OnlineRoomApi['role']>(null)
  const [room, setRoom] = useState<RoomState | null>(null)
  const [peerOnline, setPeerOnline] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [signal, setSignal] = useState<OnlineSignal | null>(null)
  const [retryToken, setRetryToken] = useState(0)

  const clientRef = useRef<mqtt.MqttClient | null>(null)
  const roomRef = useRef<RoomState | null>(null)
  const roleRef = useRef<OnlineRoomApi['role']>(null)
  const gameRef = useRef<GameState | null>(null)
  const pendingRef = useRef(false)
  const seenActionsRef = useRef<Set<string>>(new Set())
  const peerLastSeenRef = useRef<number>(0)
  const stateReceivedRef = useRef(false)
  const cancelledRef = useRef(false)
  const clientIdRef = useRef(getOrCreateClientId())

  const clientId = clientIdRef.current

  const stateTopic = normalizedCode ? roomTopic(normalizedCode, 'state') : ''
  const presenceTopic = normalizedCode ? roomTopic(normalizedCode, 'presence') : ''
  const joinTopic = normalizedCode ? roomTopic(normalizedCode, 'join') : ''
  const actionTopic = normalizedCode ? roomTopic(normalizedCode, 'action') : ''
  const signalTopic = normalizedCode ? roomTopic(normalizedCode, 'signal') : ''
  const pubLobbyTopic = normalizedCode ? lobbyTopic(normalizedCode) : ''

  const syncLobbyListing = useCallback((next: RoomState) => {
    const client = clientRef.current
    if (!client || !pubLobbyTopic) return
    if (next.isPublic && next.status === 'waiting' && !next.guestOnline) {
      const listing: LobbyRoomListing = {
        v: 1,
        code: next.code,
        kind: 'go',
        size: next.size,
        hostName: next.hostName,
        hostFriendCode: next.hostFriendCode,
        createdAt: next.createdAt,
        updatedAt: Date.now(),
      }
      client.publish(pubLobbyTopic, JSON.stringify(listing), { qos: 0, retain: true })
    } else if (next.isPublic) {
      client.publish(pubLobbyTopic, '', { qos: 0, retain: true })
    }
  }, [pubLobbyTopic])

  const publishState = useCallback((next: RoomState) => {
    const client = clientRef.current
    if (!client) return
    client.publish(stateTopic, JSON.stringify(next), { qos: 1, retain: true })
    syncLobbyListing(next)
  }, [stateTopic, syncLobbyListing])

  const publishPresence = useCallback((type: 'online' | 'offline' | 'ping') => {
    const client = clientRef.current
    if (!client) return
    const message: PresenceMessage = { type, id: clientId, ts: Date.now() }
    client.publish(presenceTopic, JSON.stringify(message), { qos: 1, retain: false })
  }, [clientId, presenceTopic])

  const sendSignal = useCallback((to: string, type: SignalMessage['type'], message?: string) => {
    const client = clientRef.current
    if (!client) return
    const payload: SignalMessage = { type, to, message, ts: Date.now() }
    client.publish(signalTopic, JSON.stringify(payload), { qos: 1, retain: false })
  }, [signalTopic])

  const sendJoin = useCallback((displayName: string) => {
    const client = clientRef.current
    if (!client) return
    const payload: JoinMessage = {
      type: 'join',
      from: clientId,
      name: displayName,
      friendCode: getMyFriendCode(),
      ts: Date.now(),
    }
    client.publish(joinTopic, JSON.stringify(payload), { qos: 1, retain: false })
  }, [clientId, joinTopic])

  const publishAction = useCallback((action: OnlineAction) => {
    const client = clientRef.current
    if (!client) return
    const payload: ActionMessage = { type: 'action', id: makeActionId(), from: clientId, action, ts: Date.now() }
    client.publish(actionTopic, JSON.stringify(payload), { qos: 1, retain: false })
    pendingRef.current = true
    setPending(true)
    window.setTimeout(() => {
      if (pendingRef.current) {
        pendingRef.current = false
        setPending(false)
        setNotice('Không nhận được phản hồi từ chủ phòng.')
      }
    }, 4000)
  }, [actionTopic, clientId])

  const handleGuestAction = useCallback((room: RoomState, game: GameState, action: OnlineAction): { room: RoomState; game: GameState; error?: string; notice?: string } => {
    const now = Date.now()
    if (room.status !== 'playing') return { room, game, error: 'Ván chưa bắt đầu.' }
    if (action.kind === 'move') {
      if (game.phase !== 'playing' || game.toPlay !== WHITE) return { room, game, error: 'Không phải lượt của khách.' }
      const outcome = playMove(game, action.index)
      if (!outcome.ok) return { room, game, error: outcome.error ?? 'Nước đi không hợp lệ.' }
      const nextGame = outcome.state
      const nextRoom = applyMoveToRoom(room, nextGame, action.index, false)
      return { room: nextRoom, game: nextGame }
    }
    if (action.kind === 'pass') {
      if (game.phase !== 'playing' || game.toPlay !== WHITE) return { room, game, error: 'Không phải lượt của khách.' }
      const outcome = passTurn(game)
      if (!outcome.ok) return { room, game, error: outcome.error ?? 'Không thể bỏ lượt lúc này.' }
      const nextGame = outcome.state
      const nextRoom = applyMoveToRoom(room, nextGame, null, true)
      return {
        room: nextRoom,
        game: nextGame,
        notice: nextGame.phase === 'scoring' ? 'Hai bên đã bỏ lượt. Cùng đếm điểm.' : undefined,
      }
    }
    if (action.kind === 'resign') {
      if (game.phase !== 'playing') return { room, game, error: 'Ván đã kết thúc.' }
      const nextGame = resignGame(game, WHITE)
      const nextRoom: RoomState = {
        ...room,
        status: 'finished',
        game: toNetGame(nextGame),
        moves: room.moves,
        updatedAt: now,
        seq: room.seq + 1,
      }
      return { room: nextRoom, game: nextGame }
    }
    if (action.kind === 'toggle-dead') {
      if (game.phase !== 'scoring') return { room, game, error: 'Chưa ở pha đếm điểm.' }
      const deadSet = new Set(room.deadStones)
      const nextDead = toggleDeadGroup(game.board, game.size, action.index, deadSet)
      const nextRoom: RoomState = {
        ...room,
        deadStones: [...nextDead],
        updatedAt: now,
        seq: room.seq + 1,
      }
      return { room: nextRoom, game }
    }
    if (action.kind === 'finish-scoring') {
      if (game.phase !== 'scoring') return { room, game, error: 'Chưa ở pha đếm điểm.' }
      const deadSet = new Set(room.deadStones)
      const nextGame = finishScoringGame(game, deadSet)
      const nextRoom: RoomState = {
        ...room,
        status: 'finished',
        game: toNetGame(nextGame),
        deadStones: room.deadStones,
        updatedAt: now,
        seq: room.seq + 1,
      }
      return { room: nextRoom, game: nextGame }
    }
    return { room, game, error: 'Hành động không hỗ trợ.' }
  }, [])

  const retry = useCallback(() => {
    setRetryToken((value) => value + 1)
  }, [])

  const startGame = useCallback(() => {
    const currentRole = roleRef.current
    const currentRoom = roomRef.current
    if (currentRole !== 'host' || !currentRoom) return
    if (currentRoom.status !== 'waiting' || !currentRoom.guestOnline) return
    const next: RoomState = {
      ...currentRoom,
      status: 'playing',
      updatedAt: Date.now(),
      seq: currentRoom.seq + 1,
    }
    roomRef.current = next
    setRoom(next)
    publishState(next)
  }, [publishState])

  const play = useCallback((index: number) => {
    const currentRole = roleRef.current
    const currentRoom = roomRef.current
    if (currentRole === 'host') {
      if (!currentRoom || !gameRef.current) return
      const game = gameRef.current
      if (currentRoom.status !== 'playing' || game.phase !== 'playing' || game.toPlay !== BLACK) {
        return
      }
      const outcome = playMove(game, index)
      if (!outcome.ok) {
        setNotice(outcome.error ?? 'Nước đi không hợp lệ.')
        return
      }
      const nextGame = outcome.state
      const nextRoom = applyMoveToRoom(currentRoom, nextGame, index, false)
      gameRef.current = nextGame
      roomRef.current = nextRoom
      setRoom(nextRoom)
      publishState(nextRoom)
      return
    }
    if (currentRole === 'guest') {
      if (!currentRoom) return
      if (!isMyTurn(currentRoom, WHITE, pendingRef.current)) return
      publishAction({ kind: 'move', index })
    }
  }, [publishAction, publishState])

  const pass = useCallback(() => {
    const currentRole = roleRef.current
    const currentRoom = roomRef.current
    if (currentRole === 'host') {
      if (!currentRoom || !gameRef.current) return
      const game = gameRef.current
      if (currentRoom.status !== 'playing' || game.phase !== 'playing' || game.toPlay !== BLACK) return
      const outcome = passTurn(game)
      if (!outcome.ok) {
        setNotice(outcome.error ?? 'Không thể bỏ lượt lúc này.')
        return
      }
      const nextGame = outcome.state
      const nextRoom = applyMoveToRoom(currentRoom, nextGame, null, true)
      gameRef.current = nextGame
      roomRef.current = nextRoom
      setRoom(nextRoom)
      publishState(nextRoom)
      return
    }
    if (currentRole === 'guest') {
      if (!currentRoom) return
      if (!isMyTurn(currentRoom, WHITE, pendingRef.current)) return
      publishAction({ kind: 'pass' })
    }
  }, [publishAction, publishState])

  const resign = useCallback(() => {
    const currentRole = roleRef.current
    const currentRoom = roomRef.current
    if (!currentRoom) return
    if (currentRole === 'host') {
      if (!gameRef.current || currentRoom.status !== 'playing') return
      const game = gameRef.current
      if (game.phase !== 'playing') return
      const nextGame = resignGame(game, BLACK)
      const now = Date.now()
      const nextRoom: RoomState = {
        ...currentRoom,
        status: 'finished',
        game: toNetGame(nextGame),
        moves: currentRoom.moves,
        updatedAt: now,
        seq: currentRoom.seq + 1,
      }
      gameRef.current = nextGame
      roomRef.current = nextRoom
      setRoom(nextRoom)
      publishState(nextRoom)
      return
    }
    if (currentRole === 'guest') {
      if (currentRoom.status !== 'playing') return
      publishAction({ kind: 'resign' })
    }
  }, [publishState])

  const toggleDead = useCallback((index: number) => {
    const currentRole = roleRef.current
    const currentRoom = roomRef.current
    if (!currentRoom || currentRoom.status !== 'playing' || currentRoom.game.phase !== 'scoring') return
    if (currentRole === 'host') {
      if (!gameRef.current) return
      const deadSet = new Set(currentRoom.deadStones)
      const nextDead = toggleDeadGroup(gameRef.current.board, gameRef.current.size, index, deadSet)
      const now = Date.now()
      const nextRoom: RoomState = {
        ...currentRoom,
        deadStones: [...nextDead],
        updatedAt: now,
        seq: currentRoom.seq + 1,
      }
      roomRef.current = nextRoom
      setRoom(nextRoom)
      publishState(nextRoom)
      return
    }
    if (currentRole === 'guest') {
      publishAction({ kind: 'toggle-dead', index })
    }
  }, [publishAction, publishState])

  const finishScoring = useCallback(() => {
    const currentRole = roleRef.current
    const currentRoom = roomRef.current
    if (!currentRoom || currentRoom.status !== 'playing' || currentRoom.game.phase !== 'scoring') return
    if (currentRole === 'host') {
      if (!gameRef.current) return
      const deadSet = new Set(currentRoom.deadStones)
      const nextGame = finishScoringGame(gameRef.current!, deadSet)
      const now = Date.now()
      const nextRoom: RoomState = {
        ...currentRoom,
        status: 'finished',
        game: toNetGame(nextGame),
        deadStones: currentRoom.deadStones,
        updatedAt: now,
        seq: currentRoom.seq + 1,
      }
      gameRef.current = nextGame
      roomRef.current = nextRoom
      setRoom(nextRoom)
      publishState(nextRoom)
      return
    }
    if (currentRole === 'guest') {
      publishAction({ kind: 'finish-scoring' })
    }
  }, [publishState])

  const rematch = useCallback(() => {
    const currentRole = roleRef.current
    const currentRoom = roomRef.current
    if (currentRole !== 'host' || !currentRoom) return
    const size = currentRoom.size
    const komi = size === 19 ? 7.5 : 6.5
    const newGame = createGame(size, { komi })
    const now = Date.now()
    const nextRoom: RoomState = {
      ...currentRoom,
      status: 'playing',
      game: toNetGame(newGame),
      deadStones: [],
      moves: [],
      updatedAt: now,
      seq: currentRoom.seq + 1,
    }
    gameRef.current = newGame
    roomRef.current = nextRoom
    setRoom(nextRoom)
    publishState(nextRoom)
  }, [publishState])

  const requestRematch = useCallback(() => {
    const currentRoom = roomRef.current
    if (!currentRoom) return
    if (roleRef.current === 'host') {
      rematch()
      return
    }
    if (roleRef.current === 'guest') {
      sendSignal(
        currentRoom.hostId,
        'rematch-request',
        `${currentRoom.guestName || 'Khách'} muốn tái đấu!`,
      )
      setNotice('Đã gửi yêu cầu tái đấu tới chủ phòng.')
    }
  }, [rematch, sendSignal])

  const closeRoom = useCallback(() => {
    const currentRole = roleRef.current
    const currentRoom = roomRef.current
    const client = clientRef.current
    if (currentRole === 'host') {
      if (client && currentRoom) {
        client.publish(stateTopic, '', { qos: 1, retain: true })
        if (pubLobbyTopic) {
          client.publish(pubLobbyTopic, '', { qos: 0, retain: true })
        }
      }
      const code = normalizedCode
      if (code) {
        window.localStorage.removeItem(`covy.online.host.${code}`)
        window.localStorage.removeItem(`covy.online.createSize.${code}`)
        window.localStorage.removeItem(`covy.online.opts.${code}`)
      }
    }
    if (client) client.end(true)
    clientRef.current = null
    roomRef.current = null
    gameRef.current = null
    roleRef.current = null
    setRole(null)
    setRoom(null)
    setConnection('closed')
  }, [normalizedCode, stateTopic])

  useEffect(() => {
    if (!normalizedCode) {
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
    gameRef.current = null
    seenActionsRef.current = new Set()
    setRole(null)
    setRoom(null)
    setError(null)
    setNotice(null)
    setSignal(null)
    setPending(false)
    pendingRef.current = false
    setPeerOnline(false)
    setConnection('connecting')

    const hostKey = window.localStorage.getItem(`covy.online.host.${normalizedCode}`)
    const hostKeyHash = hostKey ? hashKey(hostKey) : null

    const client = mqtt.connect(brokerForCode(normalizedCode), {
      clientId: `covy-${clientId}-${Math.random().toString(36).slice(2, 6)}`,
      clean: true,
      keepalive: 30,
      reconnectPeriod: 2000,
      connectTimeout: 8000,
      protocolVersion: 4,
      will: {
        topic: roomTopic(normalizedCode, 'presence'),
        payload: JSON.stringify({ type: 'offline', id: clientId, ts: Date.now() }),
        qos: 1,
        retain: false,
      },
    })
    clientRef.current = client

    const handleState = (payloadBuffer: Buffer) => {
      const text = payloadBuffer.toString()
      if (text === '') {
        roomRef.current = null
        gameRef.current = null
        setRoom(null)
        setError('Phòng đã đóng.')
        return
      }
      let parsed: RoomState
      try {
        parsed = JSON.parse(text) as RoomState
      } catch {
        return
      }
      if (parsed.code !== normalizedCode || parsed.v !== 1) return

      const currentRoom = roomRef.current
      if (!currentRoom) {
        stateReceivedRef.current = true
        if (hostKeyHash && parsed.hostKeyHash === hostKeyHash) {
          roleRef.current = 'host'
          setRole('host')
          const rebuilt = rebuildGameSafe(parsed)
          gameRef.current = rebuilt
          const claimed: RoomState = {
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
          const nextRole: OnlineRoomApi['role'] =
            parsed.guestId === clientId || parsed.guestId === null ? 'guest' : 'spectator'
          roleRef.current = nextRole
          setRole(nextRole)
          roomRef.current = parsed
          setRoom(parsed)
          if (nextRole === 'guest') {
            sendJoin(name.trim() || 'Khách')
          }
        }
        return
      }

      if (parsed.seq <= currentRoom.seq && parsed.updatedAt <= currentRoom.updatedAt) {
        return
      }
      roomRef.current = parsed
      setRoom(parsed)
      if (pendingRef.current) {
        pendingRef.current = false
        setPending(false)
      }
      if (roleRef.current === 'host') {
        // keep gameRef in sync if host somehow received newer state (shouldn't)
      }
      if (roleRef.current === 'guest' && parsed.guestId === clientId) {
        // ensure
      }
    }

    const handlePresence = (payloadBuffer: Buffer) => {
      let parsed: PresenceMessage
      try {
        parsed = JSON.parse(payloadBuffer.toString()) as PresenceMessage
      } catch {
        return
      }
      if (parsed.id === clientId) return
      const currentRoom = roomRef.current
      if (!currentRoom) return

      if (roleRef.current === 'host') {
        if (parsed.id === currentRoom.guestId) {
          if (parsed.type === 'online' || parsed.type === 'ping') {
            peerLastSeenRef.current = Date.now()
            setPeerOnline(true)
            if (!currentRoom.guestOnline || currentRoom.guestName !== (parsed as PresenceMessage & { name?: string }).name) {
              const next: RoomState = {
                ...currentRoom,
                guestName: (parsed as PresenceMessage & { name?: string }).name || currentRoom.guestName,
                guestOnline: true,
                updatedAt: Date.now(),
                seq: currentRoom.seq + 1,
              }
              roomRef.current = next
              setRoom(next)
              publishState(next)
            }
          } else if (parsed.type === 'offline') {
            setPeerOnline(false)
            if (currentRoom.guestOnline) {
              const next: RoomState = {
                ...currentRoom,
                guestOnline: false,
                updatedAt: Date.now(),
                seq: currentRoom.seq + 1,
              }
              roomRef.current = next
              setRoom(next)
              publishState(next)
            }
          }
        }
      } else if (roleRef.current === 'guest') {
        if (parsed.id === currentRoom.hostId) {
          if (parsed.type === 'online' || parsed.type === 'ping') {
            peerLastSeenRef.current = Date.now()
            setPeerOnline(true)
          } else if (parsed.type === 'offline') {
            setPeerOnline(false)
            setNotice('Chủ phòng mất kết nối.')
          }
        }
      }
    }

    const handleJoin = (payloadBuffer: Buffer) => {
      if (roleRef.current !== 'host') return
      const currentRoom = roomRef.current
      if (!currentRoom) return
      let parsed: JoinMessage
      try {
        parsed = JSON.parse(payloadBuffer.toString()) as JoinMessage
      } catch {
        return
      }
      if (parsed.type !== 'join') return

      const now = Date.now()
      if (currentRoom.guestId === parsed.from) {
        peerLastSeenRef.current = now
        setPeerOnline(true)
        const shouldAutoStart =
          currentRoom.status === 'waiting' && Boolean(currentRoom.autoStart)
        const next: RoomState = {
          ...currentRoom,
          guestName: parsed.name || currentRoom.guestName,
          guestFriendCode: parsed.friendCode || currentRoom.guestFriendCode,
          guestOnline: true,
          status: shouldAutoStart ? 'playing' : currentRoom.status,
          updatedAt: now,
          seq: currentRoom.seq + 1,
        }
        roomRef.current = next
        setRoom(next)
        publishState(next)
        sendSignal(parsed.from, 'joined', 'Đã vào phòng.')
        return
      }
      if (currentRoom.guestId === null || (!currentRoom.guestOnline && currentRoom.status === 'waiting')) {
        peerLastSeenRef.current = now
        setPeerOnline(true)
        const shouldAutoStart =
          currentRoom.status === 'waiting' && Boolean(currentRoom.autoStart)
        const next: RoomState = {
          ...currentRoom,
          guestId: parsed.from,
          guestName: parsed.name,
          guestFriendCode: parsed.friendCode ?? null,
          guestOnline: true,
          status: shouldAutoStart ? 'playing' : currentRoom.status,
          updatedAt: now,
          seq: currentRoom.seq + 1,
        }
        roomRef.current = next
        setRoom(next)
        publishState(next)
        sendSignal(
          parsed.from,
          'joined',
          shouldAutoStart ? 'Đã ghép trận! Ván đấu bắt đầu.' : 'Đã vào phòng.',
        )
        return
      }
      sendSignal(parsed.from, 'full', 'Phòng đã đủ người.')
    }

    const handleAction = (payloadBuffer: Buffer) => {
      if (roleRef.current !== 'host') return
      const currentRoom = roomRef.current
      const currentGame = gameRef.current
      if (!currentRoom || !currentGame) return
      let parsed: ActionMessage
      try {
        parsed = JSON.parse(payloadBuffer.toString()) as ActionMessage
      } catch {
        return
      }
      if (parsed.type !== 'action') return
      if (parsed.from !== currentRoom.guestId) return
      if (seenActionsRef.current.has(parsed.id)) return
      seenActionsRef.current.add(parsed.id)
      if (seenActionsRef.current.size > 300) {
        const trimmed = [...seenActionsRef.current].slice(-150)
        seenActionsRef.current = new Set(trimmed)
      }

      const result = handleGuestAction(currentRoom, currentGame, parsed.action)
      if (result.error) {
        sendSignal(parsed.from, 'error', result.error)
        return
      }
      roomRef.current = result.room
      gameRef.current = result.game
      setRoom(result.room)
      publishState(result.room)
      if (result.notice) {
        sendSignal(parsed.from, 'info', result.notice)
      }
    }

    const handleSignal = (payloadBuffer: Buffer) => {
      let parsed: SignalMessage
      try {
        parsed = JSON.parse(payloadBuffer.toString()) as SignalMessage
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
      // Wait for retained state
      window.setTimeout(() => {
        if (cancelledRef.current) return
        if (stateReceivedRef.current) return
        if (hostKeyHash) {
          // Create room
          const sizeValue = Number(window.localStorage.getItem(`covy.online.createSize.${normalizedCode}`)) || 9
          const size = (sizeValue === 13 || sizeValue === 19 ? sizeValue : 9) as 9 | 13 | 19
          const opts = readRoomOptions(normalizedCode)
          const created = createEmptyRoom(
            normalizedCode,
            clientId,
            name.trim() || 'Chủ phòng',
            hostKeyHash,
            size,
            {
              hostFriendCode: getMyFriendCode(),
              isPublic: opts.isPublic,
              autoStart: opts.autoStart,
            },
          )
          const game = createGame(size, { komi: size === 19 ? 7.5 : 6.5 })
          gameRef.current = game
          roomRef.current = created
          roleRef.current = 'host'
          stateReceivedRef.current = true
          setRole('host')
          setRoom(created)
          publishState(created)
        } else {
          setError('Không tìm thấy phòng. Kiểm tra lại mã phòng.')
        }
      }, 1500)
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
      if (cancelledRef.current) return
      setConnection('reconnecting')
    })

    client.on('close', () => {
      if (cancelledRef.current) return
      setConnection('reconnecting')
    })

    client.on('offline', () => {
      if (cancelledRef.current) return
      setConnection('reconnecting')
    })

    client.on('error', (err) => {
      if (cancelledRef.current) return
      console.error('MQTT error', err)
      setError('Lỗi kết nối máy chủ. Vui lòng thử lại.')
      setConnection('error')
    })

    // Heartbeat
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
  }, [normalizedCode, name, clientId, retryToken])

  // keep roomRef in sync with state
  useEffect(() => {
    roomRef.current = room
  }, [room])

  // keep roleRef in sync
  useEffect(() => {
    roleRef.current = role
  }, [role])

  // host gameRef rebuild when room changes? Only on claim; handled.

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
    pass,
    resign,
    toggleDead,
    finishScoring,
    rematch,
    requestRematch,
    closeRoom,
  }
}

// imports used
