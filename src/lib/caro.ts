/**
 * Caro (Gomoku) 15×15 — năm quân liên tiếp.
 * Bàn cờ: 0 trống, 1 đen, 2 trắng.
 */

export const CARO_SIZE = 15
export const BLACK = 1 as const
export const WHITE = 2 as const

export type Player = typeof BLACK | typeof WHITE
export type Board = Uint8Array

export type CaroLevel = 'beginner' | 'casual' | 'intermediate'

export interface WinInfo {
  winner: Player
  line: number[]
}

export interface CaroMove {
  index: number
  player: Player
  moveNumber: number
}

const DIRECTIONS: Array<[number, number]> = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
]

export function createCaroBoard(): Board {
  return new Uint8Array(CARO_SIZE * CARO_SIZE)
}

export function cloneBoard(board: Board): Board {
  return new Uint8Array(board)
}

export function indexOf(x: number, y: number): number {
  return y * CARO_SIZE + x
}

export function xOf(index: number): number {
  return index % CARO_SIZE
}

export function yOf(index: number): number {
  return Math.floor(index / CARO_SIZE)
}

export function isInside(x: number, y: number): boolean {
  return x >= 0 && x < CARO_SIZE && y >= 0 && y < CARO_SIZE
}

export function otherPlayer(player: Player): Player {
  return player === BLACK ? WHITE : BLACK
}

export function isEmpty(board: Board, index: number): boolean {
  return board[index] === 0
}

export function isFull(board: Board): boolean {
  for (let index = 0; index < board.length; index += 1) {
    if (board[index] === 0) return false
  }
  return true
}

export function countStones(board: Board): number {
  let count = 0
  for (let index = 0; index < board.length; index += 1) {
    if (board[index] !== 0) count += 1
  }
  return count
}

export function applyMove(
  board: Board,
  index: number,
  player: Player,
): Board {
  const next = cloneBoard(board)
  next[index] = player
  return next
}

export function undoMove(board: Board, index: number): Board {
  const next = cloneBoard(board)
  next[index] = 0
  return next
}

/** Trả về toàn bộ đường thắng (>= 5 quân) đi qua `index`. */
export function findWinLine(
  board: Board,
  index: number,
  player: Player,
): number[] | null {
  const x = xOf(index)
  const y = yOf(index)
  if (board[index] !== player) return null

  for (const [dx, dy] of DIRECTIONS) {
    const line: number[] = [index]

    let nx = x - dx
    let ny = y - dy
    while (isInside(nx, ny) && board[indexOf(nx, ny)] === player) {
      line.unshift(indexOf(nx, ny))
      nx -= dx
      ny -= dy
    }

    nx = x + dx
    ny = y + dy
    while (isInside(nx, ny) && board[indexOf(nx, ny)] === player) {
      line.push(indexOf(nx, ny))
      nx += dx
      ny += dy
    }

    if (line.length >= 5) return line
  }
  return null
}

/** Đường dài nhất đi qua `index` (dùng cho bài học). */
export function findLongestLine(
  board: Board,
  index: number,
  player: Player,
): number[] {
  const x = xOf(index)
  const y = yOf(index)
  let best: number[] = [index]

  for (const [dx, dy] of DIRECTIONS) {
    const line: number[] = [index]

    let nx = x - dx
    let ny = y - dy
    while (isInside(nx, ny) && board[indexOf(nx, ny)] === player) {
      line.unshift(indexOf(nx, ny))
      nx -= dx
      ny -= dy
    }

    nx = x + dx
    ny = y + dy
    while (isInside(nx, ny) && board[indexOf(nx, ny)] === player) {
      line.push(indexOf(nx, ny))
      nx += dx
      ny += dy
    }

    if (line.length > best.length) best = line
  }
  return best
}

export function checkWinner(board: Board, lastIndex: number): WinInfo | null {
  const player = board[lastIndex]
  if (player !== BLACK && player !== WHITE) return null
  const line = findWinLine(board, lastIndex, player)
  return line ? { winner: player, line } : null
}

/** Kiểm tra nhanh một nước đi có tạo 5 quân không (dùng cho AI). */
export function wouldWin(
  board: Board,
  index: number,
  player: Player,
): boolean {
  if (board[index] !== 0) return false
  board[index] = player
  const win = findWinLine(board, index, player) !== null
  board[index] = 0
  return win
}

export function legalMoves(board: Board): number[] {
  const moves: number[] = []
  for (let index = 0; index < board.length; index += 1) {
    if (board[index] === 0) moves.push(index)
  }
  return moves
}

export function nearbyMoves(board: Board, radius = 2): number[] {
  const occupied: Array<[number, number]> = []
  for (let index = 0; index < board.length; index += 1) {
    if (board[index] !== 0) occupied.push([xOf(index), yOf(index)])
  }
  if (occupied.length === 0) {
    return [indexOf(7, 7), indexOf(6, 7), indexOf(8, 7), indexOf(7, 6), indexOf(7, 8)]
  }

  const seen = new Set<number>()
  for (const [x, y] of occupied) {
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        const nx = x + dx
        const ny = y + dy
        if (!isInside(nx, ny)) continue
        const index = indexOf(nx, ny)
        if (board[index] === 0) seen.add(index)
      }
    }
  }
  if (seen.size === 0) return legalMoves(board)
  return [...seen]
}

const PATTERN_SCORE: Record<number, [number, number]> = {
  // [hai đầu mở, một đầu mở]
  1: [6, 2],
  2: [90, 20],
  3: [1400, 180],
  4: [18000, 2400],
}

function cellScore(board: Board, index: number, player: Player): number {
  const x = xOf(index)
  const y = yOf(index)
  let total = 0

  for (const [dx, dy] of DIRECTIONS) {
    let count = 1
    let open = 0

    let nx = x - dx
    let ny = y - dy
    while (isInside(nx, ny) && board[indexOf(nx, ny)] === player) {
      count += 1
      nx -= dx
      ny -= dy
    }
    if (isInside(nx, ny) && board[indexOf(nx, ny)] === 0) open += 1

    nx = x + dx
    ny = y + dy
    while (isInside(nx, ny) && board[indexOf(nx, ny)] === player) {
      count += 1
      nx += dx
      ny += dy
    }
    if (isInside(nx, ny) && board[indexOf(nx, ny)] === 0) open += 1

    if (count >= 5) {
      total += 1_000_000
      continue
    }
    const score = PATTERN_SCORE[count]
    if (score) total += score[open === 2 ? 0 : open === 1 ? 1 : 0]
  }

  // Ưu tiên gần trung tâm ở giai đoạn đầu.
  const center = (CARO_SIZE - 1) / 2
  total += Math.max(0, 14 - (Math.abs(x - center) + Math.abs(y - center))) * 2
  return total
}

function bestImmediateThreat(board: Board, player: Player): number {
  let best = 0
  for (const index of nearbyMoves(board, 1)) {
    if (board[index] !== 0) continue
    board[index] = player
    const win = findWinLine(board, index, player) !== null
    const score = win ? 10_000_000 : cellScore(board, index, player)
    board[index] = 0
    if (score > best) best = score
  }
  return best
}

export function chooseCaroMove(
  board: Board,
  player: Player,
  level: CaroLevel = 'casual',
): number | null {
  const candidates = nearbyMoves(board, 2)
  if (candidates.length === 0) return null

  // 1. Thắng ngay nếu có thể.
  for (const index of candidates) {
    if (wouldWin(board, index, player)) return index
  }

  // 2. Chặn đối thủ thắng ngay.
  const opponent = otherPlayer(player)
  for (const index of candidates) {
    if (wouldWin(board, index, opponent)) return index
  }

  if (level === 'beginner') {
    const center = indexOf(7, 7)
    if (countStones(board) === 0) {
      return Math.random() < 0.5 ? center : candidates[Math.floor(Math.random() * candidates.length)]
    }
    if (Math.random() < 0.65) {
      return candidates[Math.floor(Math.random() * candidates.length)]
    }
  }

  const scored = candidates
    .map((index) => {
      board[index] = player
      const attack = cellScore(board, index, player)
      const opponentThreat = bestImmediateThreat(board, opponent)
      board[index] = 0

      const defense = cellScore(board, index, opponent)
      let score = attack * 1.08 + defense + Math.random() * 12
      if (opponentThreat >= 1_000_000) score -= 900_000
      else score -= opponentThreat * 0.35
      return { index, score }
    })
    .sort((a, b) => b.score - a.score)

  if (level === 'casual' && scored.length > 3 && Math.random() < 0.12) {
    const pick = scored[Math.floor(Math.random() * Math.min(4, scored.length))]
    return pick.index
  }

  return scored[0]?.index ?? null
}

export function levelLabel(level: CaroLevel): string {
  if (level === 'beginner') return 'Nhập môn'
  if (level === 'intermediate') return 'Khó'
  return 'Vừa sức'
}

export const CARO_COLUMNS = 'ABCDEFGHJKLMNOP'

export function columnLabel(x: number): string {
  return CARO_COLUMNS[x] ?? '?'
}

export function pointName(index: number): string {
  return `${columnLabel(xOf(index))}${yOf(index) + 1}`
}
