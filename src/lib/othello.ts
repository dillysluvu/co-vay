export const OTHELLO_SIZE = 8
export const OTHELLO_BLACK = 1 as const
export const OTHELLO_WHITE = -1 as const
export type OthelloPlayer = typeof OTHELLO_BLACK | typeof OTHELLO_WHITE
export type OthelloLevel = 'easy' | 'medium' | 'hard'
export type OthelloBoard = Int8Array

const DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
]

const POS_WEIGHTS = [
  120, -24, 20, 8, 8, 20, -24, 120,
  -24, -44, -6, -4, -4, -6, -44, -24,
  20, -6, 14, 4, 4, 14, -6, 20,
  8, -4, 4, 2, 2, 4, -4, 8,
  8, -4, 4, 2, 2, 4, -4, 8,
  20, -6, 14, 4, 4, 14, -6, 20,
  -24, -44, -6, -4, -4, -6, -44, -24,
  120, -24, 20, 8, 8, 20, -24, 120,
]

export function indexOf(x: number, y: number): number {
  return y * OTHELLO_SIZE + x
}

export function xOf(index: number): number {
  return index % OTHELLO_SIZE
}

export function yOf(index: number): number {
  return Math.floor(index / OTHELLO_SIZE)
}

export function otherPlayer(player: OthelloPlayer): OthelloPlayer {
  return player === OTHELLO_BLACK ? OTHELLO_WHITE : OTHELLO_BLACK
}

export function pointLabel(index: number): string {
  const cols = 'ABCDEFGH'
  return `${cols[xOf(index)]}${yOf(index) + 1}`
}

export function createOthelloBoard(): OthelloBoard {
  const board = new Int8Array(64)
  board[indexOf(3, 3)] = OTHELLO_WHITE
  board[indexOf(4, 4)] = OTHELLO_WHITE
  board[indexOf(3, 4)] = OTHELLO_BLACK
  board[indexOf(4, 3)] = OTHELLO_BLACK
  return board
}

export function cloneOthelloBoard(board: OthelloBoard): OthelloBoard {
  return new Int8Array(board)
}

export function flippedIndices(
  board: OthelloBoard,
  index: number,
  player: OthelloPlayer,
): number[] {
  if (index < 0 || index >= 64 || board[index] !== 0) return []
  const x = xOf(index)
  const y = yOf(index)
  const opp = otherPlayer(player)
  const flipped: number[] = []

  for (const [dx, dy] of DIRS) {
    let cx = x + dx
    let cy = y + dy
    const line: number[] = []
    while (cx >= 0 && cx < 8 && cy >= 0 && cy < 8) {
      const idx = indexOf(cx, cy)
      const cell = board[idx]
      if (cell === opp) {
        line.push(idx)
      } else if (cell === player) {
        if (line.length > 0) flipped.push(...line)
        break
      } else {
        break
      }
      cx += dx
      cy += dy
    }
  }
  return flipped
}

export function legalMoves(
  board: OthelloBoard,
  player: OthelloPlayer,
): number[] {
  const out: number[] = []
  for (let i = 0; i < 64; i += 1) {
    if (board[i] === 0 && flippedIndices(board, i, player).length > 0) {
      out.push(i)
    }
  }
  return out
}

export function applyOthelloMove(
  board: OthelloBoard,
  index: number,
  player: OthelloPlayer,
): { board: OthelloBoard; flipped: number[] } | null {
  const flipped = flippedIndices(board, index, player)
  if (flipped.length === 0) return null
  const next = cloneOthelloBoard(board)
  next[index] = player
  for (const idx of flipped) next[idx] = player
  return { board: next, flipped }
}

export function countDiscs(board: OthelloBoard): {
  black: number
  white: number
  empty: number
} {
  let black = 0
  let white = 0
  let empty = 0
  for (let i = 0; i < 64; i += 1) {
    if (board[i] === OTHELLO_BLACK) black += 1
    else if (board[i] === OTHELLO_WHITE) white += 1
    else empty += 1
  }
  return { black, white, empty }
}

export function isOthelloOver(board: OthelloBoard): boolean {
  return (
    legalMoves(board, OTHELLO_BLACK).length === 0 &&
    legalMoves(board, OTHELLO_WHITE).length === 0
  )
}

export function othelloWinner(
  board: OthelloBoard,
): OthelloPlayer | 'draw' | null {
  if (!isOthelloOver(board)) return null
  const { black, white } = countDiscs(board)
  if (black > white) return OTHELLO_BLACK
  if (white > black) return OTHELLO_WHITE
  return 'draw'
}

function evaluate(board: OthelloBoard, perspective: OthelloPlayer): number {
  const { black, white, empty } = countDiscs(board)
  const myCount = perspective === OTHELLO_BLACK ? black : white
  const oppCount = perspective === OTHELLO_BLACK ? white : black

  if (empty === 0) return (myCount - oppCount) * 100

  let pos = 0
  for (let i = 0; i < 64; i += 1) {
    if (board[i] === perspective) pos += POS_WEIGHTS[i]
    else if (board[i] === -perspective) pos -= POS_WEIGHTS[i]
  }

  const myMob = legalMoves(board, perspective).length
  const oppMob = legalMoves(board, otherPlayer(perspective)).length
  const mobScore = (myMob - oppMob) * 10
  const discWeight = empty <= 14 ? 8 : 1
  return pos + mobScore + (myCount - oppCount) * discWeight
}

function negamax(
  board: OthelloBoard,
  turn: OthelloPlayer,
  depth: number,
  alpha: number,
  beta: number,
  passedLast: boolean,
): number {
  if (depth === 0) return evaluate(board, turn)

  const moves = legalMoves(board, turn)
  if (moves.length === 0) {
    if (passedLast) {
      const { black, white } = countDiscs(board)
      const diff = turn === OTHELLO_BLACK ? black - white : white - black
      return diff * 1000
    }
    return -negamax(board, otherPlayer(turn), depth - 1, -beta, -alpha, true)
  }

  moves.sort((a, b) => POS_WEIGHTS[b] - POS_WEIGHTS[a])

  let best = -Infinity
  for (const mv of moves) {
    const applied = applyOthelloMove(board, mv, turn)
    if (!applied) continue
    const score = -negamax(
      applied.board,
      otherPlayer(turn),
      depth - 1,
      -beta,
      -alpha,
      false,
    )
    if (score > best) best = score
    if (score > alpha) alpha = score
    if (alpha >= beta) break
  }
  return best
}

export function chooseOthelloMove(
  board: OthelloBoard,
  aiColor: OthelloPlayer,
  level: OthelloLevel,
): number | null {
  const moves = legalMoves(board, aiColor)
  if (moves.length === 0) return null
  if (moves.length === 1) return moves[0]

  if (level === 'easy') {
    const scored = moves
      .map((m) => ({
        m,
        s: POS_WEIGHTS[m] + Math.random() * 45,
      }))
      .sort((a, b) => b.s - a.s)
    return scored[0].m
  }

  const depth = level === 'medium' ? 3 : 5
  let bestMove = moves[0]
  let bestScore = -Infinity
  let alpha = -Infinity

  moves.sort((a, b) => POS_WEIGHTS[b] - POS_WEIGHTS[a])

  for (const mv of moves) {
    const applied = applyOthelloMove(board, mv, aiColor)
    if (!applied) continue
    const raw = -negamax(
      applied.board,
      otherPlayer(aiColor),
      depth - 1,
      -Infinity,
      -alpha,
      false,
    )
    const jitter = level === 'medium' ? 6 : 0.5
    const score = raw > alpha ? raw + Math.random() * jitter : raw
    if (score > bestScore) {
      bestScore = score
      bestMove = mv
    }
    if (raw > alpha) alpha = raw
  }
  return bestMove
}
