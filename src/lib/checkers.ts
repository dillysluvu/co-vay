export const CHECKERS_SIZE = 8
export type CheckersColor = 'r' | 'w'
export type CheckersLevel = 'easy' | 'medium' | 'hard'

export interface CheckersPiece {
  color: CheckersColor
  king: boolean
}

export type CheckersBoard = (CheckersPiece | null)[]

export interface CheckersMove {
  from: number
  to: number
  captures: number[]
  path: number[]
  crowned: boolean
}

export function indexOf(x: number, y: number): number {
  return y * CHECKERS_SIZE + x
}

export function xOf(index: number): number {
  return index % CHECKERS_SIZE
}

export function yOf(index: number): number {
  return Math.floor(index / CHECKERS_SIZE)
}

export function isDarkSquare(x: number, y: number): boolean {
  return (x + y) % 2 === 1
}

export function otherColor(color: CheckersColor): CheckersColor {
  return color === 'r' ? 'w' : 'r'
}

export function colorName(color: CheckersColor): string {
  return color === 'r' ? 'Đỏ' : 'Trắng'
}

export function squareLabel(index: number): string {
  const cols = 'abcdefgh'
  return `${cols[xOf(index)]}${8 - yOf(index)}`
}

export function createCheckersBoard(): CheckersBoard {
  const board: CheckersBoard = Array(64).fill(null)
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      if (!isDarkSquare(x, y)) continue
      if (y <= 2) board[indexOf(x, y)] = { color: 'w', king: false }
      else if (y >= 5) board[indexOf(x, y)] = { color: 'r', king: false }
    }
  }
  return board
}

export function cloneCheckersBoard(board: CheckersBoard): CheckersBoard {
  return board.map((p) => (p ? { ...p } : null))
}

function directionsFor(piece: CheckersPiece): ReadonlyArray<readonly [number, number]> {
  if (piece.king) {
    return [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]
  }
  return piece.color === 'r'
    ? [
        [-1, -1],
        [1, -1],
      ]
    : [
        [-1, 1],
        [1, 1],
      ]
}

function reachesCrownRank(color: CheckersColor, y: number): boolean {
  return (color === 'r' && y === 0) || (color === 'w' && y === 7)
}

/**
 * Single-step jumps from `index` (used for interactive step-by-step multi-jump UI).
 */
export function singleJumpsFrom(
  board: CheckersBoard,
  index: number,
): Array<{ to: number; captured: number; crowned: boolean }> {
  const piece = board[index]
  if (!piece) return []
  const x = xOf(index)
  const y = yOf(index)
  const out: Array<{ to: number; captured: number; crowned: boolean }> = []

  for (const [dx, dy] of directionsFor(piece)) {
    const mx = x + dx
    const my = y + dy
    const tx = x + dx * 2
    const ty = y + dy * 2
    if (tx < 0 || tx >= 8 || ty < 0 || ty >= 8) continue
    const mid = indexOf(mx, my)
    const target = indexOf(tx, ty)
    const midPiece = board[mid]
    if (midPiece && midPiece.color !== piece.color && board[target] === null) {
      out.push({
        to: target,
        captured: mid,
        crowned: !piece.king && reachesCrownRank(piece.color, ty),
      })
    }
  }
  return out
}

/**
 * Simple (non-capturing) 1-step moves from `index`.
 */
export function simpleStepsFrom(
  board: CheckersBoard,
  index: number,
): Array<{ to: number; crowned: boolean }> {
  const piece = board[index]
  if (!piece) return []
  const x = xOf(index)
  const y = yOf(index)
  const out: Array<{ to: number; crowned: boolean }> = []

  for (const [dx, dy] of directionsFor(piece)) {
    const tx = x + dx
    const ty = y + dy
    if (tx < 0 || tx >= 8 || ty < 0 || ty >= 8) continue
    const target = indexOf(tx, ty)
    if (board[target] === null) {
      out.push({
        to: target,
        crowned: !piece.king && reachesCrownRank(piece.color, ty),
      })
    }
  }
  return out
}

export function hasAnyCapture(
  board: CheckersBoard,
  color: CheckersColor,
): boolean {
  for (let i = 0; i < 64; i += 1) {
    if (board[i]?.color === color && singleJumpsFrom(board, i).length > 0) {
      return true
    }
  }
  return false
}

/**
 * Interactive single-step legal destinations from `index`.
 * If `lockedPiece` is set (mid-multi-jump), only that piece may continue jumping.
 */
export function interactiveTargetsFrom(
  board: CheckersBoard,
  turn: CheckersColor,
  index: number,
  lockedPiece: number | null,
): Array<{ to: number; captured: number | null; crowned: boolean }> {
  const piece = board[index]
  if (!piece || piece.color !== turn) return []
  if (lockedPiece !== null && lockedPiece !== index) return []

  const jumps = singleJumpsFrom(board, index)
  if (lockedPiece !== null) {
    return jumps.map((j) => ({
      to: j.to,
      captured: j.captured,
      crowned: j.crowned,
    }))
  }

  if (hasAnyCapture(board, turn)) {
    return jumps.map((j) => ({
      to: j.to,
      captured: j.captured,
      crowned: j.crowned,
    }))
  }

  return simpleStepsFrom(board, index).map((s) => ({
    to: s.to,
    captured: null,
    crowned: s.crowned,
  }))
}

export function applyInteractiveStep(
  board: CheckersBoard,
  from: number,
  to: number,
  captured: number | null,
): { board: CheckersBoard; crowned: boolean; mustContinue: boolean } {
  const next = cloneCheckersBoard(board)
  const piece = next[from]
  if (!piece) return { board: next, crowned: false, mustContinue: false }
  const crowned = !piece.king && reachesCrownRank(piece.color, yOf(to))
  next[from] = null
  if (captured !== null) next[captured] = null
  next[to] = { color: piece.color, king: piece.king || crowned }
  // Standard Checkers: crowning ends the jump chain
  const mustContinue =
    captured !== null && !crowned && singleJumpsFrom(next, to).length > 0
  return { board: next, crowned, mustContinue }
}

/**
 * Full-turn legal moves (complete jump sequences) for AI & game-over checks.
 */
function collectJumpChains(
  board: CheckersBoard,
  origin: number,
  current: number,
  captures: number[],
  path: number[],
  out: CheckersMove[],
): void {
  const jumps = singleJumpsFrom(board, current)
  if (jumps.length === 0) {
    if (captures.length > 0) {
      out.push({
        from: origin,
        to: current,
        captures,
        path,
        crowned: false,
      })
    }
    return
  }

  for (const jump of jumps) {
    const next = cloneCheckersBoard(board)
    const piece = next[current]!
    next[current] = null
    next[jump.captured] = null
    next[jump.to] = { color: piece.color, king: piece.king || jump.crowned }

    const nextCaptures = [...captures, jump.captured]
    const nextPath = [...path, jump.to]
    if (jump.crowned) {
      out.push({
        from: origin,
        to: jump.to,
        captures: nextCaptures,
        path: nextPath,
        crowned: true,
      })
    } else {
      collectJumpChains(next, origin, jump.to, nextCaptures, nextPath, out)
    }
  }
}

export function allLegalMoves(
  board: CheckersBoard,
  color: CheckersColor,
): CheckersMove[] {
  const captures: CheckersMove[] = []
  for (let i = 0; i < 64; i += 1) {
    if (board[i]?.color === color) {
      collectJumpChains(board, i, i, [], [i], captures)
    }
  }
  if (captures.length > 0) return captures

  const quiet: CheckersMove[] = []
  for (let i = 0; i < 64; i += 1) {
    if (board[i]?.color !== color) continue
    for (const step of simpleStepsFrom(board, i)) {
      quiet.push({
        from: i,
        to: step.to,
        captures: [],
        path: [i, step.to],
        crowned: step.crowned,
      })
    }
  }
  return quiet
}

export function applyFullMove(
  board: CheckersBoard,
  move: CheckersMove,
): CheckersBoard {
  const next = cloneCheckersBoard(board)
  const piece = next[move.from]
  if (!piece) return next
  next[move.from] = null
  for (const cap of move.captures) next[cap] = null
  next[move.to] = {
    color: piece.color,
    king: piece.king || move.crowned || reachesCrownRank(piece.color, yOf(move.to)),
  }
  return next
}

export function countPieces(board: CheckersBoard): {
  red: number
  white: number
  redKings: number
  whiteKings: number
} {
  let red = 0
  let white = 0
  let redKings = 0
  let whiteKings = 0
  for (const p of board) {
    if (!p) continue
    if (p.color === 'r') {
      red += 1
      if (p.king) redKings += 1
    } else {
      white += 1
      if (p.king) whiteKings += 1
    }
  }
  return { red, white, redKings, whiteKings }
}

export function checkersWinner(
  board: CheckersBoard,
  turn: CheckersColor,
): CheckersColor | null {
  const counts = countPieces(board)
  if (counts.red === 0) return 'w'
  if (counts.white === 0) return 'r'
  if (allLegalMoves(board, turn).length === 0) return otherColor(turn)
  return null
}

function evaluate(board: CheckersBoard, perspective: CheckersColor): number {
  let score = 0
  for (let i = 0; i < 64; i += 1) {
    const p = board[i]
    if (!p) continue
    const x = xOf(i)
    const y = yOf(i)
    let val = p.king ? 185 : 100
    if (!p.king) {
      const adv = p.color === 'r' ? 7 - y : y
      val += adv * 6
      if ((p.color === 'r' && y === 7) || (p.color === 'w' && y === 0)) {
        val += 12 // back row defense
      }
    } else {
      const centerDist = Math.abs(x - 3.5) + Math.abs(y - 3.5)
      val += Math.round((7 - centerDist) * 4)
    }
    if (x >= 2 && x <= 5 && y >= 2 && y <= 5) val += 8
    score += p.color === perspective ? val : -val
  }
  return score
}

function negamax(
  board: CheckersBoard,
  turn: CheckersColor,
  depth: number,
  alpha: number,
  beta: number,
): number {
  const moves = allLegalMoves(board, turn)
  if (moves.length === 0) return -10_000 - depth * 10
  if (depth === 0) return evaluate(board, turn)

  let best = -Infinity
  for (const mv of moves) {
    const next = applyFullMove(board, mv)
    const score = -negamax(next, otherColor(turn), depth - 1, -beta, -alpha)
    if (score > best) best = score
    if (score > alpha) alpha = score
    if (alpha >= beta) break
  }
  return best
}

export function chooseCheckersMove(
  board: CheckersBoard,
  aiColor: CheckersColor,
  level: CheckersLevel,
): CheckersMove | null {
  const moves = allLegalMoves(board, aiColor)
  if (moves.length === 0) return null
  if (moves.length === 1) return moves[0]

  if (level === 'easy') {
    return moves[Math.floor(Math.random() * moves.length)]
  }

  const depth = level === 'medium' ? 3 : 5
  let bestMove = moves[0]
  let bestScore = -Infinity
  let alpha = -Infinity

  for (const mv of moves) {
    const next = applyFullMove(board, mv)
    const raw = -negamax(next, otherColor(aiColor), depth - 1, -Infinity, -alpha)
    const jitter = level === 'medium' ? 8 : 1
    const score = raw > alpha ? raw + Math.random() * jitter : raw
    if (score > bestScore) {
      bestScore = score
      bestMove = mv
    }
    if (raw > alpha) alpha = raw
  }
  return bestMove
}

export function describeCheckersMove(move: CheckersMove): string {
  const sep = move.captures.length > 0 ? '×' : '→'
  const text = move.path.map(squareLabel).join(sep)
  return move.crowned ? `${text} (Vua)` : text
}
