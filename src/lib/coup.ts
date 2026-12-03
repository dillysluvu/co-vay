import {
  XQ_H,
  XQ_NAMES,
  XQ_SYMBOLS,
  XQ_W,
  indexOf,
  otherColor,
  xOf,
  yOf,
  type XqColor,
  type XqLevel,
  type XqPieceType,
} from './xiangqi'

export { XQ_H, XQ_NAMES, XQ_SYMBOLS, XQ_W, indexOf, otherColor, xOf, yOf }
export type { XqColor, XqLevel, XqPieceType }

export function colorName(color: XqColor): string {
  return color === 'r' ? 'Đỏ' : 'Đen'
}

export function pointLabel(index: number): string {
  const cols = 'abcdefghi'
  return `${cols[xOf(index)]}${10 - yOf(index)}`
}

export interface CoUpPiece {
  color: XqColor
  actual: XqPieceType
  hidden: boolean
  slot: XqPieceType
}

export type CoUpBoard = (CoUpPiece | null)[]

export interface CoUpMove {
  from: number
  to: number
  piece: CoUpPiece
  captured: CoUpPiece | null
  revealed: boolean
}

const SLOTS: Array<{ x: number; y: number; color: XqColor; slot: XqPieceType }> = [
  // Black back rank & pieces (excluding king at (4,0))
  { x: 0, y: 0, color: 'b', slot: 'r' },
  { x: 1, y: 0, color: 'b', slot: 'h' },
  { x: 2, y: 0, color: 'b', slot: 'e' },
  { x: 3, y: 0, color: 'b', slot: 'a' },
  { x: 5, y: 0, color: 'b', slot: 'a' },
  { x: 6, y: 0, color: 'b', slot: 'e' },
  { x: 7, y: 0, color: 'b', slot: 'h' },
  { x: 8, y: 0, color: 'b', slot: 'r' },
  { x: 1, y: 2, color: 'b', slot: 'c' },
  { x: 7, y: 2, color: 'b', slot: 'c' },
  { x: 0, y: 3, color: 'b', slot: 'p' },
  { x: 2, y: 3, color: 'b', slot: 'p' },
  { x: 4, y: 3, color: 'b', slot: 'p' },
  { x: 6, y: 3, color: 'b', slot: 'p' },
  { x: 8, y: 3, color: 'b', slot: 'p' },
  // Red back rank & pieces (excluding king at (4,9))
  { x: 0, y: 9, color: 'r', slot: 'r' },
  { x: 1, y: 9, color: 'r', slot: 'h' },
  { x: 2, y: 9, color: 'r', slot: 'e' },
  { x: 3, y: 9, color: 'r', slot: 'a' },
  { x: 5, y: 9, color: 'r', slot: 'a' },
  { x: 6, y: 9, color: 'r', slot: 'e' },
  { x: 7, y: 9, color: 'r', slot: 'h' },
  { x: 8, y: 9, color: 'r', slot: 'r' },
  { x: 1, y: 7, color: 'r', slot: 'c' },
  { x: 7, y: 7, color: 'r', slot: 'c' },
  { x: 0, y: 6, color: 'r', slot: 'p' },
  { x: 2, y: 6, color: 'r', slot: 'p' },
  { x: 4, y: 6, color: 'r', slot: 'p' },
  { x: 6, y: 6, color: 'r', slot: 'p' },
  { x: 8, y: 6, color: 'r', slot: 'p' },
]

const POOL: XqPieceType[] = [
  'r', 'r', 'h', 'h', 'e', 'e', 'a', 'a', 'c', 'c', 'p', 'p', 'p', 'p', 'p',
]

function shuffle<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function createCoUpBoard(): CoUpBoard {
  const board: CoUpBoard = Array(XQ_W * XQ_H).fill(null)
  board[indexOf(4, 0)] = { color: 'b', actual: 'k', hidden: false, slot: 'k' }
  board[indexOf(4, 9)] = { color: 'r', actual: 'k', hidden: false, slot: 'k' }

  const blackPool = shuffle(POOL)
  const redPool = shuffle(POOL)
  let bi = 0
  let ri = 0

  for (const s of SLOTS) {
    const actual = s.color === 'b' ? blackPool[bi++] : redPool[ri++]
    board[indexOf(s.x, s.y)] = {
      color: s.color,
      actual,
      hidden: true,
      slot: s.slot,
    }
  }
  return board
}

export function cloneCoUpBoard(board: CoUpBoard): CoUpBoard {
  return board.map((p) => (p ? { ...p } : null))
}

export function effectiveType(piece: CoUpPiece): XqPieceType {
  return piece.hidden ? piece.slot : piece.actual
}

function inside(x: number, y: number): boolean {
  return x >= 0 && x < XQ_W && y >= 0 && y < XQ_H
}

function inPalace(x: number, y: number, color: XqColor): boolean {
  if (x < 3 || x > 5) return false
  return color === 'r' ? y >= 7 && y <= 9 : y >= 0 && y <= 2
}

function crossedRiver(y: number, color: XqColor): boolean {
  return color === 'r' ? y <= 4 : y >= 5
}

function pseudoMovesFrom(board: CoUpBoard, from: number): number[] {
  const piece = board[from]
  if (!piece) return []
  const x = xOf(from)
  const y = yOf(from)
  const type = effectiveType(piece)
  const targets: number[] = []

  const pushIfValid = (tx: number, ty: number) => {
    if (!inside(tx, ty)) return
    const target = board[indexOf(tx, ty)]
    if (!target || target.color !== piece.color) {
      targets.push(indexOf(tx, ty))
    }
  }

  if (type === 'k') {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const tx = x + dx
      const ty = y + dy
      if (inPalace(tx, ty, piece.color)) pushIfValid(tx, ty)
    }
  } else if (type === 'a') {
    // Trong Cờ Úp: Sĩ khi đã lật được phép rời cung đi chéo 1 ô toàn bàn!
    // Khi còn úp (ở vị trí xuất phát), đi chéo vào cung như cờ tướng chuẩn.
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const tx = x + dx
      const ty = y + dy
      if (!inside(tx, ty)) continue
      if (piece.hidden && !inPalace(tx, ty, piece.color)) continue
      pushIfValid(tx, ty)
    }
  } else if (type === 'e') {
    // Trong Cờ Úp: Tượng khi đã lật được phép qua sông đi chéo 2 ô toàn bàn (vẫn cản mắt tượng)!
    for (const [dx, dy] of [[2, 2], [2, -2], [-2, 2], [-2, -2]]) {
      const tx = x + dx
      const ty = y + dy
      if (!inside(tx, ty)) continue
      if (piece.hidden && crossedRiver(ty, piece.color)) continue
      const eye = indexOf(x + dx / 2, y + dy / 2)
      if (board[eye] !== null) continue
      pushIfValid(tx, ty)
    }
  } else if (type === 'h') {
    const jumps: Array<[number, number, number, number]> = [
      [1, 2, 0, 1], [-1, 2, 0, 1], [1, -2, 0, -1], [-1, -2, 0, -1],
      [2, 1, 1, 0], [2, -1, 1, 0], [-2, 1, -1, 0], [-2, -1, -1, 0],
    ]
    for (const [dx, dy, lx, ly] of jumps) {
      const tx = x + dx
      const ty = y + dy
      if (!inside(tx, ty)) continue
      if (board[indexOf(x + lx, y + ly)] !== null) continue
      pushIfValid(tx, ty)
    }
  } else if (type === 'r') {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let tx = x + dx
      let ty = y + dy
      while (inside(tx, ty)) {
        const idx = indexOf(tx, ty)
        const target = board[idx]
        if (!target) targets.push(idx)
        else {
          if (target.color !== piece.color) targets.push(idx)
          break
        }
        tx += dx
        ty += dy
      }
    }
  } else if (type === 'c') {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let tx = x + dx
      let ty = y + dy
      let jumped = false
      while (inside(tx, ty)) {
        const idx = indexOf(tx, ty)
        const target = board[idx]
        if (!jumped) {
          if (!target) targets.push(idx)
          else jumped = true
        } else if (target) {
          if (target.color !== piece.color) targets.push(idx)
          break
        }
        tx += dx
        ty += dy
      }
    }
  } else if (type === 'p') {
    const forward = piece.color === 'r' ? -1 : 1
    pushIfValid(x, y + forward)
    if (crossedRiver(y, piece.color)) {
      pushIfValid(x - 1, y)
      pushIfValid(x + 1, y)
    }
  }

  return targets
}

function kingsFacing(board: CoUpBoard): boolean {
  let rk = -1
  let bk = -1
  for (let i = 0; i < board.length; i += 1) {
    const p = board[i]
    if (!p || p.actual !== 'k') continue
    if (p.color === 'r') rk = i
    else bk = i
  }
  if (rk < 0 || bk < 0 || xOf(rk) !== xOf(bk)) return false
  const col = xOf(rk)
  const top = Math.min(yOf(rk), yOf(bk))
  const bottom = Math.max(yOf(rk), yOf(bk))
  for (let y = top + 1; y < bottom; y += 1) {
    if (board[indexOf(col, y)] !== null) return false
  }
  return true
}

export function isCoUpInCheck(board: CoUpBoard, color: XqColor): boolean {
  const kingIndex = board.findIndex(
    (p) => p?.color === color && p.actual === 'k',
  )
  if (kingIndex < 0) return true
  if (kingsFacing(board)) return true

  const enemy = otherColor(color)
  for (let i = 0; i < board.length; i += 1) {
    if (board[i]?.color !== enemy) continue
    if (pseudoMovesFrom(board, i).includes(kingIndex)) return true
  }
  return false
}

export function applyCoUpMove(
  board: CoUpBoard,
  from: number,
  to: number,
): { board: CoUpBoard; move: CoUpMove } {
  const next = cloneCoUpBoard(board)
  const source = next[from]!
  const captured = next[to]
  const revealed = source.hidden
  const movedPiece: CoUpPiece = {
    ...source,
    hidden: false,
  }
  next[from] = null
  next[to] = movedPiece
  return {
    board: next,
    move: { from, to, piece: movedPiece, captured, revealed },
  }
}

export function legalCoUpMovesFrom(board: CoUpBoard, from: number): number[] {
  const piece = board[from]
  if (!piece) return []
  const legal: number[] = []
  for (const to of pseudoMovesFrom(board, from)) {
    const { board: next } = applyCoUpMove(board, from, to)
    if (!isCoUpInCheck(next, piece.color)) legal.push(to)
  }
  return legal
}

export function allCoUpMoves(board: CoUpBoard, color: XqColor): CoUpMove[] {
  const out: CoUpMove[] = []
  for (let from = 0; from < board.length; from += 1) {
    const piece = board[from]
    if (!piece || piece.color !== color) continue
    for (const to of legalCoUpMovesFrom(board, from)) {
      out.push({
        from,
        to,
        piece: { ...piece, hidden: false },
        captured: board[to],
        revealed: piece.hidden,
      })
    }
  }
  return out
}

export function coUpGameResult(
  board: CoUpBoard,
  sideToMove: XqColor,
): { winner: XqColor; reason: 'checkmate' | 'stalemate' } | null {
  if (allCoUpMoves(board, sideToMove).length > 0) return null
  return {
    winner: otherColor(sideToMove),
    reason: isCoUpInCheck(board, sideToMove) ? 'checkmate' : 'stalemate',
  }
}

export function describeCoUpMove(move: CoUpMove): string {
  const name = XQ_NAMES[move.piece.actual]
  const suffix = move.revealed ? ' (lật)' : ''
  return `${name} ${pointLabel(move.from)}→${pointLabel(move.to)}${suffix}`
}

const VALUE: Record<XqPieceType, number> = {
  k: 10_000,
  r: 900,
  c: 470,
  h: 420,
  e: 290, // Tượng cờ úp qua sông mạnh hơn cờ tướng chuẩn
  a: 260, // Sĩ cờ úp rời cung cơ động hơn
  p: 130,
}

const HIDDEN_EXPECTED = 310

function evaluateFair(board: CoUpBoard, perspective: XqColor): number {
  let score = 0
  for (let i = 0; i < board.length; i += 1) {
    const p = board[i]
    if (!p) continue
    const x = xOf(i)
    const y = yOf(i)
    let val = p.hidden ? HIDDEN_EXPECTED : VALUE[p.actual]
    if (!p.hidden && p.actual === 'p' && crossedRiver(y, p.color)) {
      val += 95
    }
    if (!p.hidden && (p.actual === 'h' || p.actual === 'c' || p.actual === 'r')) {
      val += (4 - Math.abs(x - 4)) * 5
    }
    score += p.color === perspective ? val : -val
  }
  return score
}

function negamax(
  board: CoUpBoard,
  turn: XqColor,
  depth: number,
  alpha: number,
  beta: number,
): number {
  const moves = allCoUpMoves(board, turn)
  if (moves.length === 0) return -20_000 - depth * 16
  if (depth === 0) return evaluateFair(board, turn)

  moves.sort((a, b) => {
    const sa = (a.captured ? (a.captured.hidden ? HIDDEN_EXPECTED : VALUE[a.captured.actual]) : 0) + (a.revealed ? 35 : 0)
    const sb = (b.captured ? (b.captured.hidden ? HIDDEN_EXPECTED : VALUE[b.captured.actual]) : 0) + (b.revealed ? 35 : 0)
    return sb - sa
  })

  let best = -Infinity
  for (const mv of moves) {
    const { board: next } = applyCoUpMove(board, mv.from, mv.to)
    const score = -negamax(next, otherColor(turn), depth - 1, -beta, -alpha)
    if (score > best) best = score
    if (score > alpha) alpha = score
    if (alpha >= beta) break
  }
  return best
}

export function chooseCoUpMove(
  board: CoUpBoard,
  aiColor: XqColor,
  level: XqLevel,
): CoUpMove | null {
  const moves = allCoUpMoves(board, aiColor)
  if (moves.length === 0) return null
  if (moves.length === 1) return moves[0]

  if (level === 'beginner') {
    const scored = moves
      .map((m) => ({
        m,
        s:
          (m.captured ? 300 : 0) +
          (m.revealed ? 50 : 0) +
          Math.random() * 140,
      }))
      .sort((a, b) => b.s - a.s)
    return scored[0].m
  }

  const depth = level === 'casual' ? 2 : 3
  let bestMove = moves[0]
  let bestScore = -Infinity
  let alpha = -Infinity

  moves.sort((a, b) => {
    const sa = (a.captured ? 500 : 0) + (a.revealed ? 40 : 0)
    const sb = (b.captured ? 500 : 0) + (b.revealed ? 40 : 0)
    return sb - sa
  })

  for (const mv of moves) {
    const { board: next } = applyCoUpMove(board, mv.from, mv.to)
    const raw = -negamax(next, otherColor(aiColor), depth - 1, -Infinity, -alpha)
    const jitter = level === 'casual' ? 14 : 2
    const score = raw > alpha ? raw + Math.random() * jitter : raw
    if (score > bestScore) {
      bestScore = score
      bestMove = mv
    }
    if (raw > alpha) alpha = raw
  }
  return bestMove
}
