import { BLACK, WHITE, type Board, type GameState, type GameResult, type MoveRecord, type Phase, type Player, createGame, passTurn, playMove, pointLabel, resign, finishScoring, computeScore } from './go'
import {
  BOARD_GAME_PREFIX,
  boardKindForCode,
  createBoardSnapshot,
  type BoardAction,
  type BoardKind,
  type BoardSnapshot,
} from './onlineBoard'

export const ONLINE_BROKER_HIVE = 'wss://broker.hivemq.com:8884/mqtt'
export const ONLINE_BROKER_MOSQUITTO = 'wss://test.mosquitto.org:8081/mqtt'

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export type RoomStatus = 'waiting' | 'playing' | 'finished'

export interface NetMove {
  n: number
  i: number | null
  c: Player
  k: number
  p: boolean
}

export interface NetGame {
  size: number
  board: string
  toPlay: Player
  captures: [number, number]
  ko: number | null
  passStreak: number
  moveNumber: number
  lastMove: number | null
  lastColor: Player | null
  phase: Phase
  result: GameResult | null
  komi: number
  history: NetMove[]
}

export interface RoomState {
  v: 1
  code: string
  hostId: string
  hostName: string
  hostKeyHash: string
  hostFriendCode?: string
  guestId: string | null
  guestName: string | null
  guestFriendCode?: string | null
  guestOnline: boolean
  isPublic?: boolean
  autoStart?: boolean
  size: 9 | 13 | 19
  status: RoomStatus
  game: NetGame
  deadStones: number[]
  moves: number[]
  createdAt: number
  updatedAt: number
  seq: number
}

export type OnlineAction =
  | { kind: 'move'; index: number }
  | { kind: 'pass' }
  | { kind: 'resign' }
  | { kind: 'toggle-dead'; index: number }
  | { kind: 'finish-scoring' }

export interface JoinMessage {
  type: 'join'
  from: string
  name: string
  friendCode?: string
  ts: number
}

export interface ActionMessage {
  type: 'action'
  id: string
  from: string
  action: OnlineAction
  ts: number
}

export interface PresenceMessage {
  type: 'online' | 'offline' | 'ping'
  id: string
  role?: 'host' | 'guest'
  name?: string
  ts: number
}

export interface SignalMessage {
  type: 'error' | 'info' | 'full' | 'joined' | 'rematch-request'
  to: string
  message?: string
  ts: number
}

export interface RoomEnvelope<T> {
  v: 1
  room: string
  from: string
  ts: number
  payload: T
}

export type OnlineGameKind = 'go' | BoardKind

export interface BoardRoomState {
  v: 1
  kind: BoardKind
  code: string
  hostId: string
  hostName: string
  hostKeyHash: string
  hostFriendCode?: string
  guestId: string | null
  guestName: string | null
  guestFriendCode?: string | null
  guestOnline: boolean
  isPublic?: boolean
  autoStart?: boolean
  status: RoomStatus
  state: BoardSnapshot
  createdAt: number
  updatedAt: number
  seq: number
}

export interface BoardActionMessage {
  type: 'board-action'
  id: string
  from: string
  action: BoardAction
  ts: number
}

export function hashKey(value: string): string {
  let hash = 0x811c9dc5
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(36)
}

export function randomCode(length = 6): string {
  let result = ''
  for (let index = 0; index < length; index += 1) {
    result += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)]
  }
  return result
}

export function makeRoomCode(kind: OnlineGameKind): string {
  if (kind === 'go') return `H${randomCode()}`
  return `${BOARD_GAME_PREFIX[kind]}${randomCode()}`
}

export function gameKindForCode(code: string): OnlineGameKind {
  return boardKindForCode(code) ?? 'go'
}

export function brokerForCode(code: string): string {
  const prefix = code.charAt(0).toUpperCase()
  if (prefix === 'M') return ONLINE_BROKER_MOSQUITTO
  return ONLINE_BROKER_HIVE
}

export function normalizeRoomCode(input: string): string | null {
  const trimmed = input.trim()
  let raw = trimmed
  // Extract from URL/hash if needed.
  const hashMatch = trimmed.match(/#\/online\/([A-Za-z0-9]+)/)
  if (hashMatch) raw = hashMatch[1]
  else {
    const pathMatch = trimmed.match(/\/online\/([A-Za-z0-9]+)/)
    if (pathMatch) raw = pathMatch[1]
  }
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (cleaned.length === 6) return `H${cleaned}`
  if (cleaned.length !== 7) return null
  const prefix = cleaned.charAt(0)
  if (!['H', 'M', 'C', 'V', 'T', 'S', 'U', 'O', 'D', 'J'].includes(prefix)) {
    return null
  }
  return cleaned
}

export function roomTopic(code: string, suffix: string): string {
  return `covy/v1/r/${code}/${suffix}`
}

export function lobbyTopic(code: string): string {
  return `covy/v1/lobby/${code}`
}

export function friendPresenceTopic(friendCode: string): string {
  return `covy/v1/u/${friendCode}/presence`
}

export function friendInviteTopic(friendCode: string): string {
  return `covy/v1/u/${friendCode}/invite`
}

export interface LobbyRoomListing {
  v: 1
  code: string
  kind: OnlineGameKind
  size?: 9 | 13 | 19
  hostName: string
  hostFriendCode?: string
  createdAt: number
  updatedAt: number
}

export interface RoomCreationOptions {
  isPublic: boolean
  autoStart: boolean
}

export function saveRoomOptions(code: string, opts: RoomCreationOptions): void {
  try {
    window.localStorage.setItem(`covy.online.opts.${code}`, JSON.stringify(opts))
  } catch {
    // ignore storage errors
  }
}

export function readRoomOptions(code: string): RoomCreationOptions {
  try {
    const raw = window.localStorage.getItem(`covy.online.opts.${code}`)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RoomCreationOptions>
      return {
        isPublic: Boolean(parsed.isPublic),
        autoStart: Boolean(parsed.autoStart),
      }
    }
  } catch {
    // ignore
  }
  return { isPublic: false, autoStart: true }
}

export function onlineLink(code: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const path = typeof window !== 'undefined' ? window.location.pathname : '/'
  return `${origin}${path}#/online/${code}`
}

export function isValidRoomCode(code: string): boolean {
  return normalizeRoomCode(code) === code
}

export function toNetGame(game: GameState): NetGame {
  return {
    size: game.size,
    board: game.board.join(''),
    toPlay: game.toPlay,
    captures: [game.captures[BLACK], game.captures[WHITE]],
    ko: game.ko,
    passStreak: game.passStreak,
    moveNumber: game.moveNumber,
    lastMove: game.lastMove,
    lastColor: game.lastColor,
    phase: game.phase,
    result: game.result ? { ...game.result } : null,
    komi: game.komi,
    history: game.history.slice(-24).map((move: MoveRecord) => ({
      n: move.moveNumber,
      i: move.index,
      c: move.color,
      k: move.captured.length,
      p: move.pass,
    })),
  }
}

export function boardFromNet(board: string): Board {
  const result = new Uint8Array(board.length)
  for (let index = 0; index < board.length; index += 1) {
    const char = board.charAt(index)
    const value = char.charCodeAt(0) - 48
    result[index] = value === 1 || value === 2 ? value : 0
  }
  return result
}

export function createEmptyRoom(
  code: string,
  hostId: string,
  hostName: string,
  hostKeyHash: string,
  size: 9 | 13 | 19,
  extra?: { hostFriendCode?: string; isPublic?: boolean; autoStart?: boolean },
): RoomState {
  const komi = size === 19 ? 7.5 : 6.5
  const game = createGame(size, { komi })
  return {
    v: 1,
    code,
    hostId,
    hostName,
    hostKeyHash,
    hostFriendCode: extra?.hostFriendCode,
    guestId: null,
    guestName: null,
    guestFriendCode: null,
    guestOnline: false,
    isPublic: extra?.isPublic ?? false,
    autoStart: extra?.autoStart ?? true,
    size,
    status: 'waiting',
    game: toNetGame(game),
    deadStones: [],
    moves: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    seq: 1,
  }
}

export function createBoardRoom(
  code: string,
  hostId: string,
  hostName: string,
  hostKeyHash: string,
  kind: BoardKind,
  extra?: { hostFriendCode?: string; isPublic?: boolean; autoStart?: boolean },
): BoardRoomState {
  return {
    v: 1,
    kind,
    code,
    hostId,
    hostName,
    hostKeyHash,
    hostFriendCode: extra?.hostFriendCode,
    guestId: null,
    guestName: null,
    guestFriendCode: null,
    guestOnline: false,
    isPublic: extra?.isPublic ?? false,
    autoStart: extra?.autoStart ?? true,
    status: 'waiting',
    state: createBoardSnapshot(kind),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    seq: 1,
  }
}

export function rebuildGame(room: RoomState): GameState {
  const komi = room.game.komi
  let game = createGame(room.size, { komi })
  for (const move of room.moves) {
    const outcome = move < 0 ? passTurn(game) : playMove(game, move)
    if (!outcome.ok) break
    game = outcome.state
  }
  const deadSet = new Set(room.deadStones)
  if (room.game.phase === 'finished' && room.game.result) {
    if (room.game.result.reason === 'score') {
      game = finishScoring(game, deadSet)
    } else {
      const loser = room.game.result.winner === BLACK ? WHITE : BLACK
      game = resign(game, loser)
    }
  } else if (room.game.phase === 'scoring') {
    // Ensure phase is scoring if moves produced it; passTurn already did.
  }
  // Apply dead stones marker is external; game state phase may be scoring.
  if (room.game.phase === 'scoring' && game.phase !== 'scoring') {
    // fallback: force via two passes not possible; leave as is.
  }
  return { ...game, snapshots: [] }
}

export function gameFromNet(room: RoomState): GameState {
  const board = boardFromNet(room.game.board)
  return {
    size: room.game.size,
    board,
    toPlay: room.game.toPlay,
    captures: { [BLACK]: room.game.captures[0], [WHITE]: room.game.captures[1] } as Record<Player, number>,
    ko: room.game.ko,
    passStreak: room.game.passStreak,
    moveNumber: room.game.moveNumber,
    lastMove: room.game.lastMove,
    lastColor: room.game.lastColor,
    phase: room.game.phase,
    result: room.game.result ? { ...room.game.result } : null,
    history: room.game.history.map((move) => ({
      moveNumber: move.n,
      index: move.i,
      color: move.c,
      captured: Array.from({ length: move.k }, (_, i) => i), // placeholder count only
      pass: move.p,
    })),
    snapshots: [],
    positionHashes: new Set([board.join('')]),
    komi: room.game.komi,
  }
}

export function rebuildGameSafe(room: RoomState): GameState {
  const rebuilt = rebuildGame(room)
  if (rebuilt.board.join('') === room.game.board) return rebuilt
  return gameFromNet(room)
}

export function gameStatusText(
  game: NetGame,
  isHost: boolean,
  myColor: Player,
  peerOnline: boolean,
  pending: boolean,
): string {
  if (!peerOnline) return 'Đối thủ mất kết nối. Đang chờ...'
  if (game.phase === 'finished') return 'Ván đấu đã kết thúc.'
  if (game.phase === 'scoring') return 'Đang đếm điểm.'
  if (pending) return 'Đang gửi nước đi...'
  if (game.toPlay === myColor) return 'Lượt của bạn.'
  return isHost ? 'Lượt của khách.' : 'Lượt của chủ phòng.'
}

export function makeActionId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function now(): number {
  return Date.now()
}

export function isMyTurn(room: RoomState, myColor: Player, pending: boolean): boolean {
  if (pending) return false
  if (room.status !== 'playing') return false
  if (room.game.phase !== 'playing') return false
  if (!room.guestOnline && room.guestId !== null) return false
  return room.game.toPlay === myColor
}

export function canToggleDead(room: RoomState): boolean {
  return room.status === 'playing' && room.game.phase === 'scoring'
}

export function scoreFromNet(room: RoomState, deadStones: number[]) {
  const board = boardFromNet(room.game.board)
  return computeScore(board, room.size, new Set(deadStones), room.game.komi)
}

export function resultLabel(winner: Player | 'draw'): string {
  if (winner === 'draw') return 'Hòa'
  return winner === BLACK ? 'Đen thắng' : 'Trắng thắng'
}

export function scoreText(value: number | null): string {
  if (value === null) return '—'
  if (Number.isInteger(value)) return String(value)
  return value.toFixed(1)
}

export function pointLabelNet(size: number, index: number): string {
  return pointLabel(size, index)
}

export function applyMoveToRoom(
  room: RoomState,
  game: GameState,
  moveIndex: number | null,
  pass: boolean,
): RoomState {
  const moves = pass ? [...room.moves, -1] : [...room.moves, moveIndex as number]
  return {
    ...room,
    game: toNetGame(game),
    moves,
    deadStones: [],
    status: game.phase === 'finished' ? 'finished' : room.status,
    updatedAt: Date.now(),
    seq: room.seq + 1,
  }
}
