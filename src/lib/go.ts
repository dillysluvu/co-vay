/**
 * Luật cờ vây cơ bản: đặt quân, khí, bắt quân, ko, tự sát, đếm điểm.
 * Bàn cờ được lưu trong Uint8Array: 0 = trống, 1 = đen, 2 = trắng.
 */

export const BLACK = 1 as const
export const WHITE = 2 as const

export type Player = typeof BLACK | typeof WHITE
export type Cell = 0 | Player
export type Board = Uint8Array
export type Phase = 'playing' | 'scoring' | 'finished'

export interface SetupStone {
  index: number
  color: Player
}

export interface MoveRecord {
  index: number | null
  color: Player
  captured: number[]
  pass: boolean
  moveNumber: number
}

export interface GameResult {
  winner: Player | 'draw'
  reason: 'score' | 'resign'
  blackScore: number | null
  whiteScore: number | null
  margin: number | null
}

interface Snapshot {
  board: Board
  toPlay: Player
  captures: Record<Player, number>
  ko: number | null
  passStreak: number
  moveNumber: number
  lastMove: number | null
  lastColor: Player | null
  phase: Phase
  result: GameResult | null
  history: MoveRecord[]
  positionHashes: Set<string>
}

export interface GameState {
  size: number
  board: Board
  toPlay: Player
  captures: Record<Player, number>
  ko: number | null
  passStreak: number
  moveNumber: number
  lastMove: number | null
  lastColor: Player | null
  phase: Phase
  result: GameResult | null
  history: MoveRecord[]
  snapshots: Snapshot[]
  positionHashes: Set<string>
  komi: number
}

export interface GroupInfo {
  color: Player
  stones: number[]
  liberties: number[]
}

export interface Simulation {
  legal: boolean
  reason?: string
  board?: Board
  captured?: number[]
  ownGroup?: GroupInfo
  ko?: number | null
}

export interface ScoreResult {
  blackStones: number
  whiteStones: number
  blackTerritory: number
  whiteTerritory: number
  blackScore: number
  whiteScore: number
  komi: number
  winner: Player | 'draw'
  margin: number
}

const COLUMN_LETTERS = 'ABCDEFGHJKLMNOPQRST'

export function other(player: Player): Player {
  return player === BLACK ? WHITE : BLACK
}

export function colLetter(col: number): string {
  return COLUMN_LETTERS[col] ?? '?'
}

export function pointLabel(size: number, index: number): string {
  if (index < 0) return 'Bỏ lượt'
  const col = index % size
  const row = Math.floor(index / size)
  return `${colLetter(col)}${size - row}`
}

export function indexOf(size: number, col: number, row: number): number {
  return row * size + col
}

export function rowOf(size: number, index: number): number {
  return Math.floor(index / size)
}

export function colOf(size: number, index: number): number {
  return index % size
}

export function neighbors(size: number, index: number): number[] {
  const col = index % size
  const row = Math.floor(index / size)
  const result: number[] = []
  if (col > 0) result.push(index - 1)
  if (col < size - 1) result.push(index + 1)
  if (row > 0) result.push(index - size)
  if (row < size - 1) result.push(index + size)
  return result
}

export function starPoints(size: number): number[] {
  if (size === 9) {
    return [
      indexOf(9, 2, 2),
      indexOf(9, 2, 6),
      indexOf(9, 6, 2),
      indexOf(9, 6, 6),
      indexOf(9, 4, 4),
    ]
  }
  if (size === 13) {
    return [
      indexOf(13, 3, 3),
      indexOf(13, 3, 9),
      indexOf(13, 9, 3),
      indexOf(13, 9, 9),
      indexOf(13, 6, 6),
    ]
  }
  if (size === 19) {
    const points: number[] = []
    for (const row of [3, 9, 15]) {
      for (const col of [3, 9, 15]) {
        points.push(indexOf(19, col, row))
      }
    }
    return points
  }
  return [indexOf(size, Math.floor(size / 2), Math.floor(size / 2))]
}

export function isStarPoint(size: number, index: number): boolean {
  return starPoints(size).includes(index)
}

export function getGroup(board: Board, size: number, start: number): GroupInfo {
  const color = board[start]
  if (color !== BLACK && color !== WHITE) {
    return { color: BLACK, stones: [], liberties: [] }
  }

  const seen = new Uint8Array(board.length)
  const libertySeen = new Uint8Array(board.length)
  const stones: number[] = []
  const liberties: number[] = []
  const stack = [start]
  seen[start] = 1

  while (stack.length > 0) {
    const current = stack.pop()!
    stones.push(current)

    const col = current % size
    const row = Math.floor(current / size)

    if (col > 0) visit(current - 1)
    if (col < size - 1) visit(current + 1)
    if (row > 0) visit(current - size)
    if (row < size - 1) visit(current + size)
  }

  function visit(next: number) {
    const value = board[next]
    if (value === 0) {
      if (!libertySeen[next]) {
        libertySeen[next] = 1
        liberties.push(next)
      }
    } else if (value === color && !seen[next]) {
      seen[next] = 1
      stack.push(next)
    }
  }

  return { color, stones, liberties }
}

export function getAllGroups(board: Board, size: number): GroupInfo[] {
  const seen = new Uint8Array(board.length)
  const groups: GroupInfo[] = []

  for (let index = 0; index < board.length; index += 1) {
    if (board[index] === 0 || seen[index]) continue
    const group = getGroup(board, size, index)
    for (const stone of group.stones) seen[stone] = 1
    groups.push(group)
  }

  return groups
}

export function simulateMove(
  board: Board,
  size: number,
  color: Player,
  index: number,
  ko: number | null,
): Simulation {
  if (index < 0 || index >= board.length) {
    return { legal: false, reason: 'Nước đi nằm ngoài bàn cờ.' }
  }
  if (board[index] !== 0) {
    return { legal: false, reason: 'Giao điểm này đã có quân.' }
  }
  if (ko === index) {
    return { legal: false, reason: 'Luật ko: bạn không thể bắt lại ngay tại đây.' }
  }

  const next = board.slice()
  next[index] = color
  const opponent = other(color)
  const captured: number[] = []

  for (const neighbor of neighbors(size, index)) {
    if (next[neighbor] !== opponent) continue
    const group = getGroup(next, size, neighbor)
    if (group.stones.length === 0) continue
    if (group.liberties.length === 0) {
      for (const stone of group.stones) {
        next[stone] = 0
        captured.push(stone)
      }
    }
  }

  const ownGroup = getGroup(next, size, index)
  if (ownGroup.liberties.length === 0) {
    return {
      legal: false,
      reason: 'Nước này là tự sát — quân sẽ không còn khí nào.',
    }
  }

  const isSimpleKo =
    captured.length === 1 &&
    ownGroup.stones.length === 1 &&
    ownGroup.liberties.length === 1

  return {
    legal: true,
    board: next,
    captured,
    ownGroup,
    ko: isSimpleKo ? captured[0] : null,
  }
}

function boardKey(board: Board): string {
  return board.join('')
}

function snapshotOf(state: GameState): Snapshot {
  return {
    board: state.board.slice(),
    toPlay: state.toPlay,
    captures: { ...state.captures },
    ko: state.ko,
    passStreak: state.passStreak,
    moveNumber: state.moveNumber,
    lastMove: state.lastMove,
    lastColor: state.lastColor,
    phase: state.phase,
    result: state.result ? { ...state.result } : null,
    history: state.history.map((move) => ({ ...move, captured: [...move.captured] })),
    positionHashes: new Set(state.positionHashes),
  }
}

export function createGame(
  size: number,
  options: {
    setup?: SetupStone[]
    toPlay?: Player
    komi?: number
  } = {},
): GameState {
  const board = new Uint8Array(size * size)
  for (const stone of options.setup ?? []) {
    if (stone.index >= 0 && stone.index < board.length) {
      board[stone.index] = stone.color
    }
  }

  return {
    size,
    board,
    toPlay: options.toPlay ?? BLACK,
    captures: { [BLACK]: 0, [WHITE]: 0 },
    ko: null,
    passStreak: 0,
    moveNumber: 0,
    lastMove: null,
    lastColor: null,
    phase: 'playing',
    result: null,
    history: [],
    snapshots: [],
    positionHashes: new Set([boardKey(board)]),
    komi: options.komi ?? 6.5,
  }
}

export interface MoveOutcome {
  ok: boolean
  state: GameState
  error?: string
  captured?: number[]
}

export function playMove(state: GameState, index: number): MoveOutcome {
  if (state.phase !== 'playing') {
    return { ok: false, state, error: 'Ván đấu đã kết thúc.' }
  }

  const simulation = simulateMove(
    state.board,
    state.size,
    state.toPlay,
    index,
    state.ko,
  )

  if (!simulation.legal || !simulation.board) {
    return { ok: false, state, error: simulation.reason }
  }

  const color = state.toPlay
  const nextHash = boardKey(simulation.board)
  if (state.positionHashes.has(nextHash)) {
    return {
      ok: false,
      state,
      error: 'Nước này lặp lại một thế cờ đã xuất hiện (luật superko).',
    }
  }

  const captured = simulation.captured ?? []
  const history: MoveRecord = {
    index,
    color,
    captured,
    pass: false,
    moveNumber: state.moveNumber + 1,
  }

  const next: GameState = {
    ...state,
    board: simulation.board,
    toPlay: other(color),
    captures: {
      ...state.captures,
      [color]: state.captures[color] + captured.length,
    },
    ko: simulation.ko ?? null,
    passStreak: 0,
    moveNumber: state.moveNumber + 1,
    lastMove: index,
    lastColor: color,
    phase: 'playing',
    result: null,
    history: [...state.history, history],
    snapshots: [...state.snapshots, snapshotOf(state)],
    positionHashes: new Set([...state.positionHashes, nextHash]),
  }

  return { ok: true, state: next, captured }
}

export function passTurn(state: GameState): MoveOutcome {
  if (state.phase !== 'playing') {
    return { ok: false, state, error: 'Ván đấu đã kết thúc.' }
  }

  const color = state.toPlay
  const passStreak = state.passStreak + 1
  const history: MoveRecord = {
    index: null,
    color,
    captured: [],
    pass: true,
    moveNumber: state.moveNumber + 1,
  }

  const next: GameState = {
    ...state,
    toPlay: other(color),
    ko: null,
    passStreak,
    moveNumber: state.moveNumber + 1,
    lastMove: null,
    lastColor: null,
    phase: passStreak >= 2 ? 'scoring' : 'playing',
    history: [...state.history, history],
    snapshots: [...state.snapshots, snapshotOf(state)],
  }

  return { ok: true, state: next }
}

export function resign(state: GameState, color: Player): GameState {
  if (state.phase === 'finished') return state
  return {
    ...state,
    phase: 'finished',
    result: {
      winner: other(color),
      reason: 'resign',
      blackScore: null,
      whiteScore: null,
      margin: null,
    },
    snapshots: [...state.snapshots, snapshotOf(state)],
  }
}

export function computeScore(
  board: Board,
  size: number,
  deadStones: ReadonlySet<number>,
  komi: number,
): ScoreResult {
  const clean = board.slice()
  for (const index of deadStones) {
    if (index >= 0 && index < clean.length) clean[index] = 0
  }

  let blackStones = 0
  let whiteStones = 0
  for (const cell of clean) {
    if (cell === BLACK) blackStones += 1
    else if (cell === WHITE) whiteStones += 1
  }

  const visited = new Uint8Array(clean.length)
  let blackTerritory = 0
  let whiteTerritory = 0

  for (let start = 0; start < clean.length; start += 1) {
    if (clean[start] !== 0 || visited[start]) continue

    const region: number[] = []
    const stack = [start]
    visited[start] = 1
    let bordersBlack = false
    let bordersWhite = false

    while (stack.length > 0) {
      const current = stack.pop()!
      region.push(current)

      for (const neighbor of neighbors(size, current)) {
        const value = clean[neighbor]
        if (value === 0 && !visited[neighbor]) {
          visited[neighbor] = 1
          stack.push(neighbor)
        } else if (value === BLACK) {
          bordersBlack = true
        } else if (value === WHITE) {
          bordersWhite = true
        }
      }
    }

    if (bordersBlack && !bordersWhite) blackTerritory += region.length
    else if (bordersWhite && !bordersBlack) whiteTerritory += region.length
  }

  const blackScore = blackStones + blackTerritory
  const whiteScore = whiteStones + whiteTerritory + komi
  const margin = Math.abs(blackScore - whiteScore)

  return {
    blackStones,
    whiteStones,
    blackTerritory,
    whiteTerritory,
    blackScore,
    whiteScore,
    komi,
    winner:
      blackScore === whiteScore ? 'draw' : blackScore > whiteScore ? BLACK : WHITE,
    margin,
  }
}

export function territoryOwners(
  board: Board,
  size: number,
  deadStones: ReadonlySet<number> = new Set(),
): Int8Array {
  const clean = board.slice()
  for (const index of deadStones) {
    if (index >= 0 && index < clean.length) clean[index] = 0
  }

  const owners = new Int8Array(clean.length)
  const visited = new Uint8Array(clean.length)

  for (let start = 0; start < clean.length; start += 1) {
    if (clean[start] !== 0 || visited[start]) continue

    const region: number[] = []
    const stack = [start]
    visited[start] = 1
    let bordersBlack = false
    let bordersWhite = false

    while (stack.length > 0) {
      const current = stack.pop()!
      region.push(current)

      for (const neighbor of neighbors(size, current)) {
        const value = clean[neighbor]
        if (value === 0 && !visited[neighbor]) {
          visited[neighbor] = 1
          stack.push(neighbor)
        } else if (value === BLACK) {
          bordersBlack = true
        } else if (value === WHITE) {
          bordersWhite = true
        }
      }
    }

    if (bordersBlack !== bordersWhite) {
      const owner = bordersBlack ? BLACK : WHITE
      for (const point of region) owners[point] = owner
    }
  }

  return owners
}

export function finishScoring(
  state: GameState,
  deadStones: ReadonlySet<number>,
): GameState {
  const score = computeScore(state.board, state.size, deadStones, state.komi)
  return {
    ...state,
    phase: 'finished',
    result: {
      winner: score.winner,
      reason: 'score',
      blackScore: score.blackScore,
      whiteScore: score.whiteScore,
      margin: score.margin,
    },
  }
}

export function resumeGame(state: GameState): GameState {
  if (state.phase !== 'scoring') return state
  return {
    ...state,
    phase: 'playing',
    passStreak: 0,
    lastMove: null,
    lastColor: null,
  }
}

export function undo(state: GameState): GameState | null {
  if (state.snapshots.length === 0) return null
  const previous = state.snapshots[state.snapshots.length - 1]
  return {
    ...state,
    ...previous,
    board: previous.board.slice(),
    captures: { ...previous.captures },
    result: previous.result ? { ...previous.result } : null,
    history: previous.history.map((move) => ({
      ...move,
      captured: [...move.captured],
    })),
    positionHashes: new Set(previous.positionHashes),
    snapshots: state.snapshots.slice(0, -1),
  }
}

export function toggleDeadGroup(
  board: Board,
  size: number,
  index: number,
  deadStones: ReadonlySet<number>,
): Set<number> {
  if (board[index] === 0) return new Set(deadStones)
  const group = getGroup(board, size, index)
  const next = new Set(deadStones)
  const allDead = group.stones.every((stone) => next.has(stone))

  for (const stone of group.stones) {
    if (allDead) next.delete(stone)
    else next.add(stone)
  }
  return next
}

export function scoreText(score: number): string {
  return Number.isInteger(score)
    ? String(score)
    : score.toFixed(1).replace('.', ',')
}

export function formatScoreDifference(score: ScoreResult): string {
  if (score.winner === 'draw') return 'Hòa'
  const winnerName = score.winner === BLACK ? 'Đen' : 'Trắng'
  return `${winnerName} thắng ${scoreText(score.margin)} điểm`
}
