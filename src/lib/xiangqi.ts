/**
 * Cờ tướng (xiangqi) — bàn 9×10, đỏ đi trước.
 * Quân: k tướng, a sĩ, e tượng, h mã, r xe, c pháo, p tốt.
 */

export const XQ_W = 9
export const XQ_H = 10

export type XqColor = 'r' | 'b'
export type XqPieceType = 'k' | 'a' | 'e' | 'h' | 'r' | 'c' | 'p'
export type XqLevel = 'beginner' | 'casual' | 'intermediate'

export interface XqPiece {
  color: XqColor
  type: XqPieceType
}

export type XqSquare = XqPiece | null
export type XqBoard = XqSquare[]

export interface XqMove {
  from: number
  to: number
  piece: XqPiece
  captured: XqPiece | null
}

export interface XqResult {
  over: boolean
  winner: XqColor | 'draw' | null
  reason: 'checkmate' | 'stalemate' | 'capture' | null
}

const BACK_ROW: XqPieceType[] = ['r', 'h', 'e', 'a', 'k', 'a', 'e', 'h', 'r']

export const XQ_PIECE_VALUES: Record<XqPieceType, number> = {
  k: 100_000,
  r: 900,
  c: 450,
  h: 400,
  e: 200,
  a: 200,
  p: 100,
}

export const XQ_NAMES: Record<XqPieceType, string> = {
  k: 'Tướng',
  a: 'Sĩ',
  e: 'Tượng',
  h: 'Mã',
  r: 'Xe',
  c: 'Pháo',
  p: 'Tốt',
}

export const XQ_SYMBOLS: Record<XqColor, Record<XqPieceType, string>> = {
  r: { k: '帥', a: '仕', e: '相', h: '傌', r: '俥', c: '炮', p: '兵' },
  b: { k: '將', a: '士', e: '象', h: '馬', r: '車', c: '砲', p: '卒' },
}

export function indexOf(x: number, y: number): number {
  return y * XQ_W + x
}

export function xOf(index: number): number {
  return index % XQ_W
}

export function yOf(index: number): number {
  return Math.floor(index / XQ_W)
}

export function inBoard(x: number, y: number): boolean {
  return x >= 0 && x < XQ_W && y >= 0 && y < XQ_H
}

export function otherColor(color: XqColor): XqColor {
  return color === 'r' ? 'b' : 'r'
}

export function cloneBoard(board: XqBoard): XqBoard {
  return board.map((piece) => (piece ? { ...piece } : null))
}

export function createXiangqiBoard(): XqBoard {
  const board: XqBoard = Array.from({ length: XQ_W * XQ_H }, () => null)

  for (let x = 0; x < XQ_W; x += 1) {
    board[indexOf(x, 0)] = { color: 'b', type: BACK_ROW[x] }
    board[indexOf(x, 9)] = { color: 'r', type: BACK_ROW[x] }
  }
  board[indexOf(1, 2)] = { color: 'b', type: 'c' }
  board[indexOf(7, 2)] = { color: 'b', type: 'c' }
  board[indexOf(1, 7)] = { color: 'r', type: 'c' }
  board[indexOf(7, 7)] = { color: 'r', type: 'c' }

  for (const x of [0, 2, 4, 6, 8]) {
    board[indexOf(x, 3)] = { color: 'b', type: 'p' }
    board[indexOf(x, 6)] = { color: 'r', type: 'p' }
  }

  return board
}

export function inPalace(color: XqColor, x: number, y: number): boolean {
  if (x < 3 || x > 5) return false
  if (color === 'r') return y >= 7 && y <= 9
  return y >= 0 && y <= 2
}

export function crossedRiver(color: XqColor, y: number): boolean {
  return color === 'r' ? y <= 4 : y >= 5
}

function addIfTarget(
  board: XqBoard,
  moves: number[],
  x: number,
  y: number,
  color: XqColor,
): boolean {
  if (!inBoard(x, y)) return false
  const target = board[indexOf(x, y)]
  if (target && target.color === color) return false
  moves.push(indexOf(x, y))
  return !target
}

const ORTHO: Array<[number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]

const DIAG: Array<[number, number]> = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
]

/** Nước đi giả định (chưa kiểm tra tướng bị chiếu). */
export function pseudoMoves(board: XqBoard, from: number): number[] {
  const piece = board[from]
  if (!piece) return []
  const x = xOf(from)
  const y = yOf(from)
  const moves: number[] = []
  const color = piece.color

  if (piece.type === 'k') {
    for (const [dx, dy] of ORTHO) {
      const nx = x + dx
      const ny = y + dy
      if (!inPalace(color, nx, ny)) continue
      addIfTarget(board, moves, nx, ny, color)
    }
    // Tướng đối mặt: được phép bắt tướng nếu cùng cột và không có quân chắn.
    for (let ny = y + (color === 'r' ? -1 : 1); ny >= 0 && ny < XQ_H; ny += color === 'r' ? -1 : 1) {
      const target = board[indexOf(x, ny)]
      if (!target) continue
      if (target.type === 'k' && target.color !== color) moves.push(indexOf(x, ny))
      break
    }
    return moves
  }

  if (piece.type === 'a') {
    for (const [dx, dy] of DIAG) {
      const nx = x + dx
      const ny = y + dy
      if (!inPalace(color, nx, ny)) continue
      addIfTarget(board, moves, nx, ny, color)
    }
    return moves
  }

  if (piece.type === 'e') {
    for (const [dx, dy] of DIAG) {
      const nx = x + dx * 2
      const ny = y + dy * 2
      if (!inBoard(nx, ny)) continue
      if (color === 'r' && ny < 5) continue
      if (color === 'b' && ny > 4) continue
      const eye = board[indexOf(x + dx, y + dy)]
      if (eye) continue
      addIfTarget(board, moves, nx, ny, color)
    }
    return moves
  }

  if (piece.type === 'h') {
    const jumps: Array<[number, number, number, number]> = [
      [-1, -2, 0, -1],
      [1, -2, 0, -1],
      [-1, 2, 0, 1],
      [1, 2, 0, 1],
      [-2, -1, -1, 0],
      [-2, 1, -1, 0],
      [2, -1, 1, 0],
      [2, 1, 1, 0],
    ]
    for (const [dx, dy, lx, ly] of jumps) {
      const nx = x + dx
      const ny = y + dy
      if (!inBoard(nx, ny)) continue
      if (board[indexOf(x + lx, y + ly)]) continue
      addIfTarget(board, moves, nx, ny, color)
    }
    return moves
  }

  if (piece.type === 'r' || piece.type === 'c') {
    for (const [dx, dy] of ORTHO) {
      let nx = x + dx
      let ny = y + dy
      let screen = false
      while (inBoard(nx, ny)) {
        const target = board[indexOf(nx, ny)]
        if (piece.type === 'r') {
          if (!target) {
            moves.push(indexOf(nx, ny))
          } else {
            if (target.color !== color) moves.push(indexOf(nx, ny))
            break
          }
        } else {
          if (!screen) {
            if (!target) {
              moves.push(indexOf(nx, ny))
            } else {
              screen = true
            }
          } else if (target) {
            if (target.color !== color) moves.push(indexOf(nx, ny))
            break
          }
        }
        nx += dx
        ny += dy
      }
    }
    return moves
  }

  // Tốt
  const forward = color === 'r' ? -1 : 1
  addIfTarget(board, moves, x, y + forward, color)
  if (crossedRiver(color, y)) {
    addIfTarget(board, moves, x - 1, y, color)
    addIfTarget(board, moves, x + 1, y, color)
  }
  return moves
}

export function applyMove(
  board: XqBoard,
  from: number,
  to: number,
): { board: XqBoard; captured: XqPiece | null } {
  const next = cloneBoard(board)
  const captured = next[to]
  const piece = next[from]
  next[to] = piece
  next[from] = null
  return { board: next, captured }
}

function findGeneral(board: XqBoard, color: XqColor): number {
  for (let index = 0; index < board.length; index += 1) {
    const piece = board[index]
    if (piece && piece.type === 'k' && piece.color === color) return index
  }
  return -1
}

export function isAttacked(board: XqBoard, target: number, byColor: XqColor): boolean {
  for (let index = 0; index < board.length; index += 1) {
    const piece = board[index]
    if (!piece || piece.color !== byColor) continue
    if (pseudoMoves(board, index).includes(target)) return true
  }
  return false
}

export function isInCheck(board: XqBoard, color: XqColor): boolean {
  const general = findGeneral(board, color)
  if (general < 0) return true
  return isAttacked(board, general, otherColor(color))
}

export function legalMovesFrom(board: XqBoard, from: number): number[] {
  const piece = board[from]
  if (!piece) return []
  return pseudoMoves(board, from).filter((to) => {
    const next = applyMove(board, from, to)
    return !isInCheck(next.board, piece.color)
  })
}

export function allLegalMoves(board: XqBoard, color: XqColor): XqMove[] {
  const moves: XqMove[] = []
  for (let from = 0; from < board.length; from += 1) {
    const piece = board[from]
    if (!piece || piece.color !== color) continue
    for (const to of legalMovesFrom(board, from)) {
      moves.push({ from, to, piece, captured: board[to] ?? null })
    }
  }
  return moves
}

export function gameResult(board: XqBoard, colorToMove: XqColor): XqResult {
  const moves = allLegalMoves(board, colorToMove)
  if (moves.length === 0) {
    return {
      over: true,
      winner: otherColor(colorToMove),
      reason: isInCheck(board, colorToMove) ? 'checkmate' : 'stalemate',
    }
  }
  return { over: false, winner: null, reason: null }
}

export function isGameOver(board: XqBoard, colorToMove: XqColor): boolean {
  return gameResult(board, colorToMove).over
}

function pieceSquareValue(piece: XqPiece, index: number): number {
  const x = xOf(index)
  const y = yOf(index)
  let value = 0
  if (piece.type === 'p') {
    if (crossedRiver(piece.color, y)) value += 100
    value += (4 - Math.abs(x - 4)) * 8
  }
  if (piece.type === 'h' || piece.type === 'c' || piece.type === 'r') {
    value += (4 - Math.abs(x - 4)) * 4
  }
  if (piece.type === 'k') {
    value -= Math.abs(x - 4) * 6
  }
  return value
}

/** Điểm từ góc nhìn `color` (dương = có lợi). */
export function evaluateBoard(board: XqBoard, color: XqColor): number {
  let score = 0
  for (let index = 0; index < board.length; index += 1) {
    const piece = board[index]
    if (!piece) continue
    const value = XQ_PIECE_VALUES[piece.type] + pieceSquareValue(piece, index)
    score += piece.color === color ? value : -value
  }
  return score
}

function orderMoves(moves: XqMove[]): XqMove[] {
  return moves.sort(
    (a, b) =>
      (b.captured ? XQ_PIECE_VALUES[b.captured.type] : 0) -
      (a.captured ? XQ_PIECE_VALUES[a.captured.type] : 0),
  )
}

function quiescence(
  board: XqBoard,
  color: XqColor,
  alpha: number,
  beta: number,
  depth: number,
): number {
  const stand = evaluateBoard(board, color)
  if (depth <= 0) return stand
  if (stand >= beta) return beta
  let best = Math.max(alpha, stand)
  const captures = orderMoves(
    allLegalMoves(board, color).filter((move) => move.captured !== null),
  ).slice(0, 8)
  for (const move of captures) {
    const next = applyMove(board, move.from, move.to)
    const score = -quiescence(next.board, otherColor(color), -beta, -best, depth - 1)
    if (score >= beta) return beta
    if (score > best) best = score
  }
  return best
}

function negamax(
  board: XqBoard,
  color: XqColor,
  depth: number,
  alpha: number,
  beta: number,
): number {
  if (depth <= 0) return quiescence(board, color, alpha, beta, 2)
  const moves = orderMoves(allLegalMoves(board, color))
  if (moves.length === 0) return -90_000 - depth

  let best = -Infinity
  for (const move of moves) {
    const next = applyMove(board, move.from, move.to)
    const score = -negamax(next.board, otherColor(color), depth - 1, -beta, -alpha)
    if (score > best) best = score
    if (best > alpha) alpha = best
    if (alpha >= beta) break
  }
  return best
}

export function chooseXiangqiMove(
  board: XqBoard,
  color: XqColor,
  level: XqLevel = 'casual',
): XqMove | null {
  const moves = allLegalMoves(board, color)
  if (moves.length === 0) return null
  if (moves.length === 1) return moves[0]

  if (level === 'beginner') {
    const captures = moves.filter((move) => move.captured)
    if (captures.length > 0 && Math.random() < 0.55) {
      return captures[Math.floor(Math.random() * captures.length)]
    }
    return moves[Math.floor(Math.random() * moves.length)]
  }

  const depth = level === 'casual' ? 1 : 2
  const ordered = orderMoves(moves)
  const scored: { move: XqMove; score: number }[] = []
  let alpha = -Infinity

  for (const move of ordered) {
    const next = applyMove(board, move.from, move.to)
    const searchBeta =
      alpha === -Infinity
        ? Infinity
        : -(level === 'casual' ? alpha - 45 : alpha)
    const score = -negamax(next.board, otherColor(color), depth, -Infinity, searchBeta)
    if (score > alpha) alpha = score
    scored.push({ move, score: score + Math.random() * 6 })
  }
  scored.sort((a, b) => b.score - a.score)

  if (level === 'casual' && scored.length > 3 && Math.random() < 0.15) {
    return scored[Math.floor(Math.random() * 3)].move
  }
  return scored[0]?.move ?? null
}

export function levelLabel(level: XqLevel): string {
  if (level === 'beginner') return 'Nhập môn'
  if (level === 'intermediate') return 'Khó'
  return 'Vừa sức'
}

const COLUMNS = 'abcdefghi'

export function pointName(index: number): string {
  return `${COLUMNS[xOf(index)] ?? '?'}${yOf(index) + 1}`
}

export function describeMove(board: XqBoard, from: number, to: number): string {
  const piece = board[from]
  if (!piece) return `${pointName(from)}–${pointName(to)}`
  return `${XQ_NAMES[piece.type]} ${pointName(from)}–${pointName(to)}`
}

export function materialBalance(board: XqBoard): number {
  let balance = 0
  for (const piece of board) {
    if (!piece) continue
    const value = XQ_PIECE_VALUES[piece.type]
    balance += piece.color === 'r' ? value : -value
  }
  return balance
}
