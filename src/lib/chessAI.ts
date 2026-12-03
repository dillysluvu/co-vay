import { Chess, type Color, type Move, type PieceSymbol } from 'chess.js'

export type ChessLevel = 'beginner' | 'casual' | 'intermediate'

const VALUE: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
}

// Bảng vị trí đơn giản: khuyến khích quân phát triển và chiếm trung tâm.
const PAWN_TABLE = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 25, 25, 10, 5, 5,
  0, 0, 0, 20, 20, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
]

const KNIGHT_TABLE = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
]

const BISHOP_TABLE = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 10, 10, 5, 0, -10,
  -10, 5, 5, 10, 10, 5, 5, -10,
  -10, 0, 10, 10, 10, 10, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 5, 0, 0, 0, 0, 5, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
]

const ROOK_TABLE = [
  0, 0, 0, 0, 0, 0, 0, 0,
  10, 20, 20, 20, 20, 20, 20, 10,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 5, 5, 0, 0, 0,
]

const KING_TABLE = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20,
]

function tableValue(type: PieceSymbol, color: Color, row: number, col: number): number {
  const index = color === 'w' ? row * 8 + col : (7 - row) * 8 + col
  if (type === 'p') return PAWN_TABLE[index] ?? 0
  if (type === 'n') return KNIGHT_TABLE[index] ?? 0
  if (type === 'b') return BISHOP_TABLE[index] ?? 0
  if (type === 'r') return ROOK_TABLE[index] ?? 0
  if (type === 'k') return KING_TABLE[index] ?? 0
  return 0
}

/** Điểm từ góc nhìn quân trắng (dương = trắng tốt hơn). */
export function evaluateBoard(game: Chess): number {
  let total = 0
  const board = game.board()
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col]
      if (!piece) continue
      const positional = tableValue(piece.type, piece.color, row, col)
      const value = VALUE[piece.type] + positional
      total += piece.color === 'w' ? value : -value
    }
  }
  return total
}

function orderedMoves(game: Chess): Move[] {
  return game
    .moves({ verbose: true })
    .sort((a, b) => {
      const captureA = a.captured ? VALUE[a.captured] : 0
      const captureB = b.captured ? VALUE[b.captured] : 0
      const promoA = a.promotion ? VALUE[a.promotion] : 0
      const promoB = b.promotion ? VALUE[b.promotion] : 0
      return captureB + promoB - (captureA + promoA)
    })
}

function quiescence(game: Chess, alpha: number, beta: number, depth: number): number {
  const sign = game.turn() === 'w' ? 1 : -1
  const stand = evaluateBoard(game) * sign
  if (depth <= 0) return stand
  if (stand >= beta) return beta
  let best = Math.max(alpha, stand)

  const captures = game
    .moves({ verbose: true })
    .filter((move) => move.captured || move.promotion)
    .sort((a, b) => {
      const valueA = a.captured ? VALUE[a.captured] : 0
      const valueB = b.captured ? VALUE[b.captured] : 0
      return valueB - valueA
    })

  for (const move of captures) {
    game.move(move)
    const score = -quiescence(game, -beta, -best, depth - 1)
    game.undo()
    if (score >= beta) return beta
    if (score > best) best = score
  }
  return best
}

function negamax(game: Chess, depth: number, alpha: number, beta: number): number {
  if (game.isCheckmate()) return -100_000 - depth
  if (game.isDraw()) return 0
  if (depth <= 0) return quiescence(game, alpha, beta, 2)

  const moves = orderedMoves(game)
  if (moves.length === 0) return -100_000 - depth

  let best = -Infinity
  for (const move of moves) {
    game.move(move)
    const score = -negamax(game, depth - 1, -beta, -alpha)
    game.undo()
    if (score > best) best = score
    if (best > alpha) alpha = best
    if (alpha >= beta) break
  }
  return best
}

export function chooseChessMove(game: Chess, level: ChessLevel): string | null {
  const work = new Chess(game.fen())
  const moves = orderedMoves(work)
  if (moves.length === 0) return null
  if (moves.length === 1) return moves[0].san

  if (level === 'beginner') {
    const captures = moves.filter((move) => move.captured)
    if (captures.length > 0 && Math.random() < 0.55) {
      return captures[Math.floor(Math.random() * captures.length)].san
    }
    return moves[Math.floor(Math.random() * moves.length)].san
  }

  const depth = level === 'casual' ? 2 : 3
  const scores: { move: Move; score: number }[] = []
  let alpha = -Infinity

  for (const move of moves) {
    work.move(move)
    const searchBeta =
      alpha === -Infinity
        ? Infinity
        : -(level === 'casual' ? alpha - 45 : alpha)
    const score = -negamax(work, depth - 1, -Infinity, searchBeta)
    work.undo()
    if (score > alpha) alpha = score
    scores.push({ move, score: score + Math.random() * 4 })
  }

  scores.sort((a, b) => b.score - a.score)

  if (level === 'casual' && scores.length > 2 && Math.random() < 0.15) {
    const pick = scores[Math.floor(Math.random() * Math.min(3, scores.length))]
    return pick.move.san
  }
  return scores[0]?.move.san ?? null
}

export function levelLabel(level: ChessLevel): string {
  if (level === 'beginner') return 'Nhập môn'
  if (level === 'intermediate') return 'Khó'
  return 'Vừa sức'
}

const INITIAL_COUNT: Record<PieceSymbol, number> = {
  p: 8,
  n: 2,
  b: 2,
  r: 2,
  q: 1,
  k: 1,
}

export interface CapturedInfo {
  white: PieceSymbol[]
  black: PieceSymbol[]
  advantage: number
}

export function capturedPieces(game: Chess): CapturedInfo {
  const counts: Record<Color, Record<PieceSymbol, number>> = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
  }
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece) counts[piece.color][piece.type] += 1
    }
  }

  const missing = (color: Color): PieceSymbol[] => {
    const result: PieceSymbol[] = []
    for (const type of ['q', 'r', 'b', 'n', 'p'] as PieceSymbol[]) {
      const lost = INITIAL_COUNT[type] - counts[color][type]
      for (let index = 0; index < lost; index += 1) result.push(type)
    }
    return result
  }

  const blackMissing = missing('b')
  const whiteMissing = missing('w')
  const value = (pieces: PieceSymbol[]) =>
    pieces.reduce((sum, piece) => sum + VALUE[piece], 0)

  return {
    white: blackMissing,
    black: whiteMissing,
    advantage: value(blackMissing) - value(whiteMissing),
  }
}
