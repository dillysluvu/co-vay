export const JG_W = 9
export const JG_H = 10

export type JgColor = 'c' | 'h' // Cho (Xanh, đi trước) vs Han (Đỏ)
export type JgPieceType = 'k' | 'a' | 'r' | 'c' | 'h' | 'e' | 'p'
export type JgLevel = 'easy' | 'medium' | 'hard'

export interface JgPiece {
  color: JgColor
  type: JgPieceType
}

export type JgBoard = (JgPiece | null)[]

export interface JgMove {
  from: number | null // null = pass (bỏ lượt - luật Janggi)
  to: number | null
  piece: JgPiece | null
  captured: JgPiece | null
}

export const JG_SYMBOLS: Record<JgColor, Record<JgPieceType, string>> = {
  c: { k: '楚', a: '士', r: '車', c: '包', h: '馬', e: '象', p: '卒' },
  h: { k: '漢', a: '士', r: '車', c: '包', h: '馬', e: '象', p: '兵' },
}

export const JG_NAMES: Record<JgPieceType, string> = {
  k: 'Tướng',
  a: 'Sĩ',
  r: 'Xe',
  c: 'Pháo',
  h: 'Mã',
  e: 'Tượng',
  p: 'Tốt',
}

export function indexOf(x: number, y: number): number {
  return y * JG_W + x
}

export function xOf(index: number): number {
  return index % JG_W
}

export function yOf(index: number): number {
  return Math.floor(index / JG_W)
}

export function otherColor(color: JgColor): JgColor {
  return color === 'c' ? 'h' : 'c'
}

export function colorName(color: JgColor): string {
  return color === 'c' ? 'Cho (Xanh)' : 'Han (Đỏ)'
}

export function pointLabel(index: number): string {
  const cols = 'abcdefghi'
  return `${cols[xOf(index)]}${10 - yOf(index)}`
}

export function createJanggiBoard(): JgBoard {
  const board: JgBoard = Array(JG_W * JG_H).fill(null)
  const put = (x: number, y: number, color: JgColor, type: JgPieceType) => {
    board[indexOf(x, y)] = { color, type }
  }

  // Han (top, rows 0..3) — bố trí phổ biến Mã-Tượng-Tượng-Mã
  put(0, 0, 'h', 'r')
  put(1, 0, 'h', 'h')
  put(2, 0, 'h', 'e')
  put(3, 0, 'h', 'a')
  put(5, 0, 'h', 'a')
  put(6, 0, 'h', 'e')
  put(7, 0, 'h', 'h')
  put(8, 0, 'h', 'r')
  put(4, 1, 'h', 'k')
  put(1, 2, 'h', 'c')
  put(7, 2, 'h', 'c')
  for (const x of [0, 2, 4, 6, 8]) put(x, 3, 'h', 'p')

  // Cho (bottom, rows 6..9) — bố trí Mã-Tượng-Tượng-Mã
  put(0, 9, 'c', 'r')
  put(1, 9, 'c', 'h')
  put(2, 9, 'c', 'e')
  put(3, 9, 'c', 'a')
  put(5, 9, 'c', 'a')
  put(6, 9, 'c', 'e')
  put(7, 9, 'c', 'h')
  put(8, 9, 'c', 'r')
  put(4, 8, 'c', 'k')
  put(1, 7, 'c', 'c')
  put(7, 7, 'c', 'c')
  for (const x of [0, 2, 4, 6, 8]) put(x, 6, 'c', 'p')

  return board
}

export function cloneJanggiBoard(board: JgBoard): JgBoard {
  return board.map((p) => (p ? { ...p } : null))
}

function inside(x: number, y: number): boolean {
  return x >= 0 && x < JG_W && y >= 0 && y < JG_H
}

function inPalaceOf(x: number, y: number, color: JgColor): boolean {
  if (x < 3 || x > 5) return false
  return color === 'c' ? y >= 7 && y <= 9 : y >= 0 && y <= 2
}

// Các nút giao có đường chéo trong 2 cung tướng 3×3
const PALACE_DIAG_NEIGHBORS: Record<number, number[]> = {
  // Cung trên (Han: x=3..5, y=0..2)
  [indexOf(3, 0)]: [indexOf(4, 1)],
  [indexOf(5, 0)]: [indexOf(4, 1)],
  [indexOf(3, 2)]: [indexOf(4, 1)],
  [indexOf(5, 2)]: [indexOf(4, 1)],
  [indexOf(4, 1)]: [indexOf(3, 0), indexOf(5, 0), indexOf(3, 2), indexOf(5, 2)],
  // Cung dưới (Cho: x=3..5, y=7..9)
  [indexOf(3, 7)]: [indexOf(4, 8)],
  [indexOf(5, 7)]: [indexOf(4, 8)],
  [indexOf(3, 9)]: [indexOf(4, 8)],
  [indexOf(5, 9)]: [indexOf(4, 8)],
  [indexOf(4, 8)]: [indexOf(3, 7), indexOf(5, 7), indexOf(3, 9), indexOf(5, 9)],
}

// 4 đường chéo 3 điểm của 2 cung (dùng cho Xe và Pháo)
const PALACE_DIAGONALS: ReadonlyArray<readonly [number, number, number]> = [
  [indexOf(3, 0), indexOf(4, 1), indexOf(5, 2)],
  [indexOf(5, 0), indexOf(4, 1), indexOf(3, 2)],
  [indexOf(3, 7), indexOf(4, 8), indexOf(5, 9)],
  [indexOf(5, 7), indexOf(4, 8), indexOf(3, 9)],
]

function pseudoMovesFrom(board: JgBoard, from: number): number[] {
  const piece = board[from]
  if (!piece) return []
  const x = xOf(from)
  const y = yOf(from)
  const targets: number[] = []

  const pushIfValid = (idx: number) => {
    const t = board[idx]
    if (!t || t.color !== piece.color) targets.push(idx)
  }

  if (piece.type === 'k' || piece.type === 'a') {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const tx = x + dx
      const ty = y + dy
      if (inPalaceOf(tx, ty, piece.color)) pushIfValid(indexOf(tx, ty))
    }
    for (const nb of PALACE_DIAG_NEIGHBORS[from] ?? []) {
      if (inPalaceOf(xOf(nb), yOf(nb), piece.color)) pushIfValid(nb)
    }
  } else if (piece.type === 'r') {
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
    // Xe trượt trên đường chéo cung tướng
    for (const diag of PALACE_DIAGONALS) {
      const pos = diag.indexOf(from)
      if (pos === -1) continue
      for (const step of [-1, 1]) {
        let p = pos + step
        while (p >= 0 && p < 3) {
          const idx = diag[p]
          const target = board[idx]
          if (!target) targets.push(idx)
          else {
            if (target.color !== piece.color) targets.push(idx)
            break
          }
          p += step
        }
      }
    }
  } else if (piece.type === 'c') {
    // Pháo Janggi (Po): PHẢI nhảy qua đúng 1 quân KHÔNG phải Pháo để đi HOẶC ăn, và KHÔNG ăn được Pháo!
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let tx = x + dx
      let ty = y + dy
      let jumped = false
      while (inside(tx, ty)) {
        const idx = indexOf(tx, ty)
        const target = board[idx]
        if (!jumped) {
          if (target) {
            if (target.type === 'c') break // không nhảy qua pháo
            jumped = true
          }
        } else {
          if (!target) {
            targets.push(idx)
          } else {
            if (target.color !== piece.color && target.type !== 'c') {
              targets.push(idx)
            }
            break
          }
        }
        tx += dx
        ty += dy
      }
    }
    // Pháo nhảy chéo trong cung (từ góc này sang góc đối qua tâm cung)
    for (const diag of PALACE_DIAGONALS) {
      const pos = diag.indexOf(from)
      if (pos === 0 || pos === 2) {
        const mid = board[diag[1]]
        if (mid && mid.type !== 'c') {
          const farIdx = diag[pos === 0 ? 2 : 0]
          const far = board[farIdx]
          if (!far || (far.color !== piece.color && far.type !== 'c')) {
            targets.push(farIdx)
          }
        }
      }
    }
  } else if (piece.type === 'h') {
    // Mã: 1 thẳng + 1 chéo
    const jumps: Array<[number, number, number, number]> = [
      [1, 2, 0, 1], [-1, 2, 0, 1], [1, -2, 0, -1], [-1, -2, 0, -1],
      [2, 1, 1, 0], [2, -1, 1, 0], [-2, 1, -1, 0], [-2, -1, -1, 0],
    ]
    for (const [dx, dy, lx, ly] of jumps) {
      const tx = x + dx
      const ty = y + dy
      if (!inside(tx, ty)) continue
      if (board[indexOf(x + lx, y + ly)] !== null) continue
      pushIfValid(indexOf(tx, ty))
    }
  } else if (piece.type === 'e') {
    // Tượng Janggi (Sang): 1 thẳng + 2 chéo ra ngoài, kiểm tra cả 2 điểm cản!
    const jumps: Array<[number, number, number, number, number, number]> = [
      [2, 3, 0, 1, 1, 2], [-2, 3, 0, 1, -1, 2],
      [2, -3, 0, -1, 1, -2], [-2, -3, 0, -1, -1, -2],
      [3, 2, 1, 0, 2, 1], [3, -2, 1, 0, 2, -1],
      [-3, 2, -1, 0, -2, 1], [-3, -2, -1, 0, -2, -1],
    ]
    for (const [dx, dy, b1x, b1y, b2x, b2y] of jumps) {
      const tx = x + dx
      const ty = y + dy
      if (!inside(tx, ty)) continue
      if (board[indexOf(x + b1x, y + b1y)] !== null) continue
      if (board[indexOf(x + b2x, y + b2y)] !== null) continue
      pushIfValid(indexOf(tx, ty))
    }
  } else if (piece.type === 'p') {
    // Tốt: tiến 1 hoặc sang ngang 1 ngay từ đầu; vào cung địch được đi chéo tiến 1
    const forward = piece.color === 'c' ? -1 : 1
    if (inside(x, y + forward)) pushIfValid(indexOf(x, y + forward))
    if (inside(x - 1, y)) pushIfValid(indexOf(x - 1, y))
    if (inside(x + 1, y)) pushIfValid(indexOf(x + 1, y))
    const enemy = otherColor(piece.color)
    if (inPalaceOf(x, y, enemy)) {
      for (const nb of PALACE_DIAG_NEIGHBORS[from] ?? []) {
        if ((yOf(nb) - y) * forward > 0) pushIfValid(nb)
      }
    }
  }

  return targets
}

export function isJanggiInCheck(board: JgBoard, color: JgColor): boolean {
  const kingIndex = board.findIndex(
    (p) => p?.color === color && p.type === 'k',
  )
  if (kingIndex < 0) return true
  const enemy = otherColor(color)
  for (let i = 0; i < board.length; i += 1) {
    if (board[i]?.color !== enemy) continue
    if (pseudoMovesFrom(board, i).includes(kingIndex)) return true
  }
  return false
}

export function applyJanggiMove(
  board: JgBoard,
  from: number | null,
  to: number | null,
): JgBoard {
  const next = cloneJanggiBoard(board)
  if (from === null || to === null) return next
  next[to] = next[from]
  next[from] = null
  return next
}

export function legalJanggiMovesFrom(board: JgBoard, from: number): number[] {
  const piece = board[from]
  if (!piece) return []
  const legal: number[] = []
  for (const to of pseudoMovesFrom(board, from)) {
    const next = applyJanggiMove(board, from, to)
    if (!isJanggiInCheck(next, piece.color)) legal.push(to)
  }
  return legal
}

export function allJanggiMoves(board: JgBoard, color: JgColor): JgMove[] {
  const out: JgMove[] = []
  for (let from = 0; from < board.length; from += 1) {
    const piece = board[from]
    if (!piece || piece.color !== color) continue
    for (const to of legalJanggiMovesFrom(board, from)) {
      out.push({ from, to, piece, captured: board[to] })
    }
  }
  return out
}

export function janggiGameResult(
  board: JgBoard,
  sideToMove: JgColor,
): { winner: JgColor; reason: 'checkmate' | 'stalemate' } | null {
  if (allJanggiMoves(board, sideToMove).length > 0) return null
  return {
    winner: otherColor(sideToMove),
    reason: isJanggiInCheck(board, sideToMove) ? 'checkmate' : 'stalemate',
  }
}

export function describeJanggiMove(move: JgMove): string {
  if (move.from === null || move.to === null || !move.piece) {
    return 'Bỏ lượt (Han-su)'
  }
  return `${JG_NAMES[move.piece.type]} ${pointLabel(move.from)}→${pointLabel(move.to)}`
}

const VALUE: Record<JgPieceType, number> = {
  k: 10_000,
  r: 1300,
  c: 700,
  h: 500,
  e: 300,
  a: 300,
  p: 200,
}

function evaluate(board: JgBoard, perspective: JgColor): number {
  let score = 0
  for (let i = 0; i < board.length; i += 1) {
    const p = board[i]
    if (!p) continue
    const x = xOf(i)
    const y = yOf(i)
    let val = VALUE[p.type]
    if (p.type === 'p') {
      const adv = p.color === 'c' ? 9 - y : y
      val += adv * 12
    } else if (p.type === 'r' || p.type === 'h' || p.type === 'c') {
      val += (4 - Math.abs(x - 4)) * 6
    }
    score += p.color === perspective ? val : -val
  }
  return score
}

function negamax(
  board: JgBoard,
  turn: JgColor,
  depth: number,
  alpha: number,
  beta: number,
): number {
  const moves = allJanggiMoves(board, turn)
  if (moves.length === 0) return -20_000 - depth * 16
  if (depth === 0) return evaluate(board, turn)

  moves.sort((a, b) => {
    const sa = a.captured ? VALUE[a.captured.type] : 0
    const sb = b.captured ? VALUE[b.captured.type] : 0
    return sb - sa
  })

  let best = -Infinity
  for (const mv of moves) {
    const next = applyJanggiMove(board, mv.from, mv.to)
    const score = -negamax(next, otherColor(turn), depth - 1, -beta, -alpha)
    if (score > best) best = score
    if (score > alpha) alpha = score
    if (alpha >= beta) break
  }
  return best
}

export function chooseJanggiMove(
  board: JgBoard,
  aiColor: JgColor,
  level: JgLevel,
): JgMove | null {
  const moves = allJanggiMoves(board, aiColor)
  if (moves.length === 0) return null
  if (moves.length === 1) return moves[0]

  if (level === 'easy') {
    const scored = moves
      .map((m) => ({
        m,
        s: (m.captured ? VALUE[m.captured.type] : 0) + Math.random() * 240,
      }))
      .sort((a, b) => b.s - a.s)
    return scored[0].m
  }

  const depth = level === 'medium' ? 2 : 3
  let bestMove = moves[0]
  let bestScore = -Infinity
  let alpha = -Infinity

  moves.sort((a, b) => {
    const sa = a.captured ? VALUE[a.captured.type] : 0
    const sb = b.captured ? VALUE[b.captured.type] : 0
    return sb - sa
  })

  for (const mv of moves) {
    const next = applyJanggiMove(board, mv.from, mv.to)
    const raw = -negamax(next, otherColor(aiColor), depth - 1, -Infinity, -alpha)
    const jitter = level === 'medium' ? 14 : 2
    const score = raw > alpha ? raw + Math.random() * jitter : raw
    if (score > bestScore) {
      bestScore = score
      bestMove = mv
    }
    if (raw > alpha) alpha = raw
  }
  return bestMove
}
