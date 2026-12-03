/**
 * Shogi (将棋) — bàn 9×9, tiên thủ ('b') đi trước.
 *
 * Quy ước:
 * - Cột hiển thị từ 9 đến 1 (trái sang phải), hàng từ a đến i (trên xuống).
 * - Quân bị bắt đổi màu và đi vào tay người bắt, phong cấp bị mất.
 * - Có đủ luật phong cấp, thả quân, nifu (không hai tốt cùng cột) và
 *   uchifuzume (không thả tốt để chiếu hết ngay).
 */

export const SHOGI_W = 9
export const SHOGI_H = 9
export const SHOGI_SIZE = SHOGI_W * SHOGI_H

export type ShogiColor = 'b' | 'w'
export type ShogiBaseType = 'k' | 'r' | 'b' | 'g' | 's' | 'n' | 'l' | 'p'
export type ShogiHandType = Exclude<ShogiBaseType, 'k'>
export type ShogiLevel = 'beginner' | 'casual' | 'intermediate'

export interface ShogiPiece {
  color: ShogiColor
  type: ShogiBaseType
  promoted: boolean
}

export type ShogiSquare = ShogiPiece | null
export type ShogiBoard = ShogiSquare[]
export type ShogiHand = Partial<Record<ShogiHandType, number>>
export interface ShogiHands {
  b: ShogiHand
  w: ShogiHand
}

export interface ShogiPosition {
  board: ShogiBoard
  hands: ShogiHands
  turn: ShogiColor
}

export interface ShogiMove {
  from: number | null
  to: number
  drop: ShogiHandType | null
  promote: boolean
}

export interface ShogiResult {
  over: boolean
  winner: ShogiColor | null
  reason: 'checkmate' | 'stalemate' | null
}

export const SHOGI_HAND_TYPES: ShogiHandType[] = [
  'r',
  'b',
  'g',
  's',
  'n',
  'l',
  'p',
]

export const SHOGI_PIECE_VALUES: Record<ShogiBaseType, number> = {
  k: 100_000,
  r: 900,
  b: 800,
  g: 600,
  s: 500,
  n: 300,
  l: 300,
  p: 100,
}

const PROMOTED_BONUS: Record<ShogiBaseType, number> = {
  k: 0,
  r: 600,
  b: 500,
  g: 0,
  s: 100,
  n: 300,
  l: 300,
  p: 500,
}

export const SHOGI_BASE_NAMES: Record<ShogiBaseType, string> = {
  k: 'Vua',
  r: 'Xe',
  b: 'Tượng',
  g: 'Kim',
  s: 'Bạc',
  n: 'Mã',
  l: 'Thương',
  p: 'Tốt',
}

export const SHOGI_PROMOTED_NAMES: Partial<Record<ShogiBaseType, string>> = {
  r: 'Long vương',
  b: 'Long mã',
  s: 'Thành bạc',
  n: 'Thành mã',
  l: 'Thành thương',
  p: 'Thành tốt',
}

export const SHOGI_SYMBOLS: Record<ShogiBaseType, string> = {
  k: '玉',
  r: '飛',
  b: '角',
  g: '金',
  s: '銀',
  n: '桂',
  l: '香',
  p: '歩',
}

export const SHOGI_PROMOTED_SYMBOLS: Partial<Record<ShogiBaseType, string>> = {
  r: '龍',
  b: '馬',
  s: '全',
  n: '圭',
  l: '杏',
  p: 'と',
}

export function pieceSymbol(piece: ShogiPiece): string {
  if (piece.type === 'k') return piece.color === 'b' ? '玉' : '王'
  if (piece.promoted && SHOGI_PROMOTED_SYMBOLS[piece.type]) {
    return SHOGI_PROMOTED_SYMBOLS[piece.type] as string
  }
  return SHOGI_SYMBOLS[piece.type]
}

export function pieceName(piece: ShogiPiece): string {
  if (piece.promoted && SHOGI_PROMOTED_NAMES[piece.type]) {
    return SHOGI_PROMOTED_NAMES[piece.type] as string
  }
  return SHOGI_BASE_NAMES[piece.type]
}

export function indexOf(x: number, y: number): number {
  return y * SHOGI_W + x
}

export function xOf(index: number): number {
  return index % SHOGI_W
}

export function yOf(index: number): number {
  return Math.floor(index / SHOGI_W)
}

export function inBoard(x: number, y: number): boolean {
  return x >= 0 && x < SHOGI_W && y >= 0 && y < SHOGI_H
}

export function otherColor(color: ShogiColor): ShogiColor {
  return color === 'b' ? 'w' : 'b'
}

export function forwardOf(color: ShogiColor): number {
  return color === 'b' ? -1 : 1
}

export function inPromotionZone(color: ShogiColor, y: number): boolean {
  return color === 'b' ? y <= 2 : y >= 6
}

function isLastRank(color: ShogiColor, y: number): boolean {
  return color === 'b' ? y === 0 : y === 8
}

function isLastTwoRanks(color: ShogiColor, y: number): boolean {
  return color === 'b' ? y <= 1 : y >= 7
}

export function cloneBoard(board: ShogiBoard): ShogiBoard {
  return board.map((piece) => (piece ? { ...piece } : null))
}

export function cloneHands(hands: ShogiHands): ShogiHands {
  return { b: { ...hands.b }, w: { ...hands.w } }
}

export function clonePosition(position: ShogiPosition): ShogiPosition {
  return {
    board: cloneBoard(position.board),
    hands: cloneHands(position.hands),
    turn: position.turn,
  }
}

export function createShogiPosition(): ShogiPosition {
  const board: ShogiBoard = Array.from({ length: SHOGI_SIZE }, () => null)
  const back: ShogiBaseType[] = ['l', 'n', 's', 'g', 'k', 'g', 's', 'n', 'l']

  for (let x = 0; x < SHOGI_W; x += 1) {
    board[indexOf(x, 0)] = { color: 'w', type: back[x], promoted: false }
    board[indexOf(x, 8)] = { color: 'b', type: back[x], promoted: false }
  }

  // Góc nhìn tiên thủ: xe đen (hậu thủ) ở cột 8, tượng ở cột 2.
  board[indexOf(1, 1)] = { color: 'w', type: 'r', promoted: false }
  board[indexOf(7, 1)] = { color: 'w', type: 'b', promoted: false }
  board[indexOf(1, 7)] = { color: 'b', type: 'b', promoted: false }
  board[indexOf(7, 7)] = { color: 'b', type: 'r', promoted: false }

  for (let x = 0; x < SHOGI_W; x += 1) {
    board[indexOf(x, 2)] = { color: 'w', type: 'p', promoted: false }
    board[indexOf(x, 6)] = { color: 'b', type: 'p', promoted: false }
  }

  return { board, hands: { b: {}, w: {} }, turn: 'b' }
}

function step(
  board: ShogiBoard,
  from: number,
  dx: number,
  dy: number,
  color: ShogiColor,
  out: number[],
): void {
  const x = xOf(from) + dx
  const y = yOf(from) + dy
  if (!inBoard(x, y)) return
  const target = board[indexOf(x, y)]
  if (target && target.color === color) return
  out.push(indexOf(x, y))
}

function slide(
  board: ShogiBoard,
  from: number,
  dx: number,
  dy: number,
  color: ShogiColor,
  out: number[],
): void {
  let x = xOf(from) + dx
  let y = yOf(from) + dy
  while (inBoard(x, y)) {
    const target = board[indexOf(x, y)]
    if (!target) {
      out.push(indexOf(x, y))
    } else {
      if (target.color !== color) out.push(indexOf(x, y))
      break
    }
    x += dx
    y += dy
  }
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

function goldSteps(color: ShogiColor): Array<[number, number]> {
  const forward = forwardOf(color)
  return [
    [0, forward],
    [-1, forward],
    [1, forward],
    [-1, 0],
    [1, 0],
    [0, -forward],
  ]
}

function silverSteps(color: ShogiColor): Array<[number, number]> {
  const forward = forwardOf(color)
  return [
    [0, forward],
    [-1, forward],
    [1, forward],
    [-1, -forward],
    [1, -forward],
  ]
}

/** Các ô quân ở `from` có thể đi tới, chưa xét phong cấp và chiếu tướng. */
export function rawDestinations(board: ShogiBoard, from: number): number[] {
  const piece = board[from]
  if (!piece) return []
  const { type, color, promoted } = piece
  const out: number[] = []

  if (type === 'k') {
    for (const [dx, dy] of [...ORTHO, ...DIAG]) {
      step(board, from, dx, dy, color, out)
    }
    return out
  }

  if (type === 'r') {
    for (const [dx, dy] of ORTHO) slide(board, from, dx, dy, color, out)
    if (promoted) {
      for (const [dx, dy] of DIAG) step(board, from, dx, dy, color, out)
    }
    return out
  }

  if (type === 'b') {
    for (const [dx, dy] of DIAG) slide(board, from, dx, dy, color, out)
    if (promoted) {
      for (const [dx, dy] of ORTHO) step(board, from, dx, dy, color, out)
    }
    return out
  }

  if (type === 'g' || (promoted && (type === 's' || type === 'n' || type === 'l' || type === 'p'))) {
    for (const [dx, dy] of goldSteps(color)) {
      step(board, from, dx, dy, color, out)
    }
    return out
  }

  if (type === 's') {
    for (const [dx, dy] of silverSteps(color)) {
      step(board, from, dx, dy, color, out)
    }
    return out
  }

  if (type === 'n') {
    const forward = forwardOf(color)
    for (const dx of [-1, 1]) {
      const x = xOf(from) + dx
      const y = yOf(from) + 2 * forward
      if (!inBoard(x, y)) continue
      const target = board[indexOf(x, y)]
      if (target && target.color === color) continue
      out.push(indexOf(x, y))
    }
    return out
  }

  if (type === 'l') {
    const forward = forwardOf(color)
    let y = yOf(from) + forward
    const x = xOf(from)
    while (inBoard(x, y)) {
      const target = board[indexOf(x, y)]
      if (!target) {
        out.push(indexOf(x, y))
      } else {
        if (target.color !== color) out.push(indexOf(x, y))
        break
      }
      y += forward
    }
    return out
  }

  step(board, from, 0, forwardOf(color), color, out)
  return out
}

/** Tất cả biến thể nước đi (có/không phong cấp) từ một ô. */
export function rawMovesFrom(position: ShogiPosition, from: number): ShogiMove[] {
  const piece = position.board[from]
  if (!piece) return []
  const moves: ShogiMove[] = []
  const promotable =
    piece.type !== 'k' && piece.type !== 'g' && !piece.promoted

  for (const to of rawDestinations(position.board, from)) {
    const entersZone =
      inPromotionZone(piece.color, yOf(from)) ||
      inPromotionZone(piece.color, yOf(to))
    const forced =
      piece.type === 'p' || piece.type === 'l'
        ? isLastRank(piece.color, yOf(to))
        : piece.type === 'n'
          ? isLastTwoRanks(piece.color, yOf(to))
          : false

    if (promotable && entersZone) {
      if (!forced) {
        moves.push({ from, to, drop: null, promote: false })
      }
      moves.push({ from, to, drop: null, promote: true })
    } else {
      moves.push({ from, to, drop: null, promote: false })
    }
  }
  return moves
}

function addToHand(hand: ShogiHand, type: ShogiBaseType): void {
  if (type === 'k') return
  hand[type] = (hand[type] ?? 0) + 1
}

function takeFromHand(hand: ShogiHand, type: ShogiHandType): void {
  const count = hand[type] ?? 0
  if (count <= 1) delete hand[type]
  else hand[type] = count - 1
}

export function applyShogiMove(
  position: ShogiPosition,
  move: ShogiMove,
): ShogiPosition {
  const next: ShogiPosition = {
    board: cloneBoard(position.board),
    hands: cloneHands(position.hands),
    turn: otherColor(position.turn),
  }
  const mover = position.turn

  if (move.drop) {
    next.board[move.to] = {
      color: mover,
      type: move.drop,
      promoted: false,
    }
    takeFromHand(next.hands[mover], move.drop)
    return next
  }

  if (move.from === null) return next

  const piece = next.board[move.from]
  if (!piece) return next

  const captured = next.board[move.to]
  if (captured) addToHand(next.hands[mover], captured.type)

  next.board[move.to] = {
    ...piece,
    promoted: piece.promoted || move.promote,
  }
  next.board[move.from] = null
  return next
}

function findKing(board: ShogiBoard, color: ShogiColor): number {
  for (let index = 0; index < board.length; index += 1) {
    const piece = board[index]
    if (piece && piece.type === 'k' && piece.color === color) return index
  }
  return -1
}

export function isAttacked(
  board: ShogiBoard,
  target: number,
  byColor: ShogiColor,
): boolean {
  for (let index = 0; index < board.length; index += 1) {
    const piece = board[index]
    if (!piece || piece.color !== byColor) continue
    if (rawDestinations(board, index).includes(target)) return true
  }
  return false
}

export function isInCheck(
  position: ShogiPosition,
  color: ShogiColor = position.turn,
): boolean {
  const king = findKing(position.board, color)
  if (king < 0) return true
  return isAttacked(position.board, king, otherColor(color))
}

export function movesFrom(position: ShogiPosition, from: number): ShogiMove[] {
  const piece = position.board[from]
  if (!piece) return []
  return rawMovesFrom(position, from).filter((move) => {
    const next = applyShogiMove(position, move)
    return !isInCheck(next, piece.color)
  })
}

function hasUnpromotedPawnOnFile(
  board: ShogiBoard,
  color: ShogiColor,
  x: number,
): boolean {
  for (let y = 0; y < SHOGI_H; y += 1) {
    const piece = board[indexOf(x, y)]
    if (
      piece &&
      piece.color === color &&
      piece.type === 'p' &&
      !piece.promoted
    ) {
      return true
    }
  }
  return false
}

export function legalDropSquares(
  position: ShogiPosition,
  type: ShogiHandType,
  skipUchifuzume = false,
): number[] {
  const color = position.turn
  const squares: number[] = []

  for (let to = 0; to < position.board.length; to += 1) {
    if (position.board[to]) continue
    const y = yOf(to)
    const x = xOf(to)

    if ((type === 'p' || type === 'l') && isLastRank(color, y)) continue
    if (type === 'n' && isLastTwoRanks(color, y)) continue
    if (type === 'p' && hasUnpromotedPawnOnFile(position.board, color, x)) {
      continue
    }

    if (type === 'p' && !skipUchifuzume) {
      const next = applyShogiMove(position, {
        from: null,
        to,
        drop: 'p',
        promote: false,
      })
      if (isInCheck(next, otherColor(color)) && !hasAnyLegalMove(next, true)) {
        continue
      }
    }

    squares.push(to)
  }
  return squares
}

function hasAnyLegalMove(
  position: ShogiPosition,
  skipUchifuzume = false,
): boolean {
  for (let from = 0; from < position.board.length; from += 1) {
    const piece = position.board[from]
    if (piece && piece.color === position.turn) {
      if (movesFrom(position, from).length > 0) return true
    }
  }
  for (const type of SHOGI_HAND_TYPES) {
    if ((position.hands[position.turn][type] ?? 0) > 0) {
      if (legalDropSquares(position, type, skipUchifuzume).length > 0) {
        return true
      }
    }
  }
  return false
}

export function allLegalMoves(
  position: ShogiPosition,
  skipUchifuzume = false,
): ShogiMove[] {
  const moves: ShogiMove[] = []
  for (let from = 0; from < position.board.length; from += 1) {
    const piece = position.board[from]
    if (!piece || piece.color !== position.turn) continue
    moves.push(...movesFrom(position, from))
  }
  for (const type of SHOGI_HAND_TYPES) {
    if ((position.hands[position.turn][type] ?? 0) === 0) continue
    for (const to of legalDropSquares(position, type, skipUchifuzume)) {
      moves.push({ from: null, to, drop: type, promote: false })
    }
  }
  return moves
}

export function gameResult(position: ShogiPosition): ShogiResult {
  if (hasAnyLegalMove(position)) {
    return { over: false, winner: null, reason: null }
  }
  return {
    over: true,
    winner: otherColor(position.turn),
    reason: isInCheck(position, position.turn) ? 'checkmate' : 'stalemate',
  }
}

function pieceValue(piece: ShogiPiece): number {
  if (piece.type === 'k') return SHOGI_PIECE_VALUES.k
  return (
    SHOGI_PIECE_VALUES[piece.type] +
    (piece.promoted ? PROMOTED_BONUS[piece.type] : 0)
  )
}

function positionalValue(piece: ShogiPiece, index: number): number {
  const x = xOf(index)
  const y = yOf(index)

  if (piece.type === 'p') {
    return (piece.color === 'b' ? 6 - y : y - 2) * 10
  }
  if (piece.type === 'k') {
    const home = piece.color === 'b' ? y >= 7 : y <= 1
    return home ? 18 : -Math.abs(x - 4) * 2
  }
  const center = (4 - Math.abs(x - 4)) * 4 + (4 - Math.abs(y - 4)) * 2
  const advance = piece.color === 'b' ? 8 - y : y
  return center + Math.round(advance * 0.4)
}

/** Điểm từ góc nhìn `color` (dương = có lợi cho `color`). */
export function evaluateBoard(
  position: ShogiPosition,
  color: ShogiColor,
): number {
  let score = 0
  for (let index = 0; index < position.board.length; index += 1) {
    const piece = position.board[index]
    if (!piece) continue
    const value = pieceValue(piece) + positionalValue(piece, index)
    score += piece.color === color ? value : -value
  }

  for (const side of ['b', 'w'] as ShogiColor[]) {
    const sign = side === color ? 1 : -1
    for (const type of SHOGI_HAND_TYPES) {
      const count = position.hands[side][type] ?? 0
      if (count === 0) continue
      score += sign * count * SHOGI_PIECE_VALUES[type] * 0.92
    }
  }
  return score
}

function orderMoves(position: ShogiPosition, moves: ShogiMove[]): ShogiMove[] {
  return [...moves].sort((a, b) => {
    const captureA = a.from === null ? 0 : (position.board[a.to]?.type ?? null)
    const captureB = b.from === null ? 0 : (position.board[b.to]?.type ?? null)
    const valueA = captureA ? SHOGI_PIECE_VALUES[captureA] : 0
    const valueB = captureB ? SHOGI_PIECE_VALUES[captureB] : 0
    return valueB + (b.promote ? 40 : 0) - valueA - (a.promote ? 40 : 0)
  })
}

function negamax(
  position: ShogiPosition,
  depth: number,
  alpha: number,
  beta: number,
): number {
  if (depth <= 0) {
    if (isInCheck(position) && !hasAnyLegalMove(position, true)) {
      return -100_000 - depth
    }
    return evaluateBoard(position, position.turn)
  }

  const moves = orderMoves(position, allLegalMoves(position))
  if (moves.length === 0) return -100_000 - depth

  let best = -Infinity
  for (const move of moves) {
    const next = applyShogiMove(position, move)
    const score = -negamax(next, depth - 1, -beta, -alpha)
    if (score > best) best = score
    if (best > alpha) alpha = best
    if (alpha >= beta) break
  }
  return best
}

export function chooseShogiMove(
  position: ShogiPosition,
  level: ShogiLevel = 'casual',
): ShogiMove | null {
  const moves = allLegalMoves(position)
  if (moves.length === 0) return null
  if (moves.length === 1) return moves[0]

  if (level === 'beginner') {
    const captures = moves.filter(
      (move) => move.from !== null && position.board[move.to],
    )
    if (captures.length > 0 && Math.random() < 0.5) {
      return captures[Math.floor(Math.random() * captures.length)]
    }
    return moves[Math.floor(Math.random() * moves.length)]
  }

  const depth = level === 'intermediate' ? 2 : 1
  const ordered = orderMoves(position, moves)
  const scored: { move: ShogiMove; score: number }[] = []
  let alpha = -Infinity

  for (const move of ordered) {
    const next = applyShogiMove(position, move)
    const searchBeta =
      alpha === -Infinity
        ? Infinity
        : -(level === 'casual' ? alpha - 45 : alpha)
    const score = -negamax(next, depth - 1, -Infinity, searchBeta)
    if (score > alpha) alpha = score
    scored.push({ move, score: score + Math.random() * 7 })
  }
  scored.sort((a, b) => b.score - a.score)

  if (level === 'casual' && scored.length > 3 && Math.random() < 0.12) {
    return scored[Math.floor(Math.random() * Math.min(3, scored.length))].move
  }
  return scored[0]?.move ?? null
}

export function levelLabel(level: ShogiLevel): string {
  if (level === 'beginner') return 'Nhập môn'
  if (level === 'intermediate') return 'Khó'
  return 'Vừa sức'
}

const FILES = '987654321'
const RANKS = 'abcdefghi'

export function pointName(index: number): string {
  return `${FILES[xOf(index)] ?? '?'}${RANKS[yOf(index)] ?? '?'}`
}

export function describeMove(
  position: ShogiPosition,
  move: ShogiMove,
): string {
  if (move.drop) {
    return `Thả ${SHOGI_BASE_NAMES[move.drop].toLowerCase()} ${pointName(move.to)}`
  }
  if (move.from === null) return pointName(move.to)
  const piece = position.board[move.from]
  const name = piece ? pieceName(piece) : 'Quân'
  return `${name} ${pointName(move.from)}–${pointName(move.to)}${
    move.promote ? ' thành' : ''
  }`
}

export function handCount(
  position: ShogiPosition,
  color: ShogiColor,
  type: ShogiHandType,
): number {
  return position.hands[color][type] ?? 0
}

/** Khóa thế cờ để phát hiện lặp lại (sennichite). */
export function positionKey(position: ShogiPosition): string {
  const board = position.board
    .map((piece) =>
      piece
        ? `${piece.color}${piece.type}${piece.promoted ? '+' : ''}`
        : '--',
    )
    .join('')
  const hands = (['b', 'w'] as ShogiColor[])
    .map((color) => {
      const hand = SHOGI_HAND_TYPES.map(
        (type) => `${type}${position.hands[color][type] ?? 0}`,
      ).join('')
      return `${color}:${hand}`
    })
    .join('|')
  return `${board}|${hands}|${position.turn}`
}
