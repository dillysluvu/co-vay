import {
  BLACK,
  WHITE,
  computeScore,
  getGroup,
  isStarPoint,
  neighbors,
  other,
  simulateMove,
  type GameState,
  type Player,
  type Simulation,
} from './go'

export type AILevel = 'beginner' | 'casual' | 'intermediate'

export interface AIMove {
  index: number | null
  score: number
}

interface Candidate {
  index: number
  score: number
  simulation: Simulation
}

function distance(size: number, a: number, b: number): number {
  const ac = a % size
  const ar = Math.floor(a / size)
  const bc = b % size
  const br = Math.floor(b / size)
  return Math.abs(ac - bc) + Math.abs(ar - br)
}

function isOwnEye(
  board: Uint8Array,
  size: number,
  index: number,
  color: Player,
): boolean {
  const col = index % size
  const row = Math.floor(index / size)
  let orthogonal = 0
  let friendlyOrthogonal = 0

  if (col > 0) {
    orthogonal += 1
    if (board[index - 1] === color) friendlyOrthogonal += 1
  }
  if (col < size - 1) {
    orthogonal += 1
    if (board[index + 1] === color) friendlyOrthogonal += 1
  }
  if (row > 0) {
    orthogonal += 1
    if (board[index - size] === color) friendlyOrthogonal += 1
  }
  if (row < size - 1) {
    orthogonal += 1
    if (board[index + size] === color) friendlyOrthogonal += 1
  }

  if (friendlyOrthogonal !== orthogonal) return false

  let diagonalSlots = 0
  let friendlyDiagonals = 0
  for (const [dc, dr] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const c = col + dc
    const r = row + dr
    if (c < 0 || c >= size || r < 0 || r >= size) continue
    diagonalSlots += 1
    if (board[r * size + c] === color) friendlyDiagonals += 1
  }

  return diagonalSlots === 0 || friendlyDiagonals >= Math.ceil(diagonalSlots * 0.75)
}

function lineOf(size: number, index: number): number {
  const col = index % size
  const row = Math.floor(index / size)
  return Math.min(col, row, size - 1 - col, size - 1 - row) + 1
}

function countNeighbors(
  board: Uint8Array,
  size: number,
  index: number,
  color: Player,
): number {
  let count = 0
  for (const neighbor of neighbors(size, index)) {
    if (board[neighbor] === color) count += 1
  }
  return count
}

function scoreCandidate(state: GameState, index: number, level: AILevel): Candidate {
  const color = state.toPlay
  const opponent = other(color)
  const simulation = simulateMove(state.board, state.size, color, index, state.ko)

  if (!simulation.legal || !simulation.board || !simulation.ownGroup) {
    return { index, score: Number.NEGATIVE_INFINITY, simulation }
  }

  const board = simulation.board
  const captured = simulation.captured ?? []
  const ownGroup = simulation.ownGroup
  let score = 0

  score += captured.length * 18

  const liberties = ownGroup.liberties.length
  score += Math.min(liberties, 6) * 2.2
  if (liberties === 1) score -= 26

  // Cứu nhóm của mình đang bị siết.
  for (const neighbor of neighbors(state.size, index)) {
    if (state.board[neighbor] !== color) continue
    const group = getGroup(state.board, state.size, neighbor)
    if (group.liberties.length === 1 && group.liberties[0] === index) {
      score += group.stones.length * 7
    }
  }

  // Siết nhóm đối phương.
  for (const neighbor of neighbors(state.size, index)) {
    if (board[neighbor] !== opponent) continue
    const group = getGroup(board, state.size, neighbor)
    if (group.liberties.length === 1) {
      score += group.stones.length * 4
    }
  }

  if (captured.length === 0 && isOwnEye(state.board, state.size, index, color)) {
    score -= 55
  }

  const line = lineOf(state.size, index)
  if (state.moveNumber < 28) {
    if (line === 1) score -= 8
    else if (line === 2) score -= 2
    else if (line === 3) score += 5
    else if (line === 4) score += 4
  } else if (line === 1) {
    score -= 2
  }

  if (state.moveNumber < 20 && isStarPoint(state.size, index)) {
    score += 4
  }

  const friendly = countNeighbors(state.board, state.size, index, color)
  const enemy = countNeighbors(state.board, state.size, index, opponent)
  score += friendly * 2 + enemy * 1.2

  if (state.lastMove !== null) {
    const d = distance(state.size, state.lastMove, index)
    if (d <= 2) score += 3
    else if (d <= 4) score += 1
    else if (d >= 8) score -= 1
  }

  // Tránh lấp mắt/lãnh thổ của chính mình khi bàn cờ đã dày.
  if (state.moveNumber > 25 && friendly === 4 && captured.length === 0) {
    score -= 30
  }

  // Không đặt quân vào mắt đối phương nếu không có mục đích rõ ràng.
  if (captured.length === 0 && isOwnEye(state.board, state.size, index, opponent)) {
    score -= 12
  }

  const jitter = level === 'beginner' ? 4.5 : level === 'casual' ? 2.2 : 0.8
  score += Math.random() * jitter

  return { index, score, simulation }
}

function legalCandidates(state: GameState, level: AILevel): Candidate[] {
  const candidates: Candidate[] = []
  for (let index = 0; index < state.board.length; index += 1) {
    if (state.board[index] !== 0) continue
    const candidate = scoreCandidate(state, index, level)
    if (candidate.simulation.legal) candidates.push(candidate)
  }
  candidates.sort((a, b) => b.score - a.score)
  return candidates
}

function urgentCapturePoints(
  board: Uint8Array,
  size: number,
  color: Player,
): number[] {
  // Những điểm mà `color` có thể đi để bắt một nhóm đối phương chỉ còn 1 khí.
  const target = other(color)
  const seen = new Uint8Array(board.length)
  const points = new Set<number>()

  for (let index = 0; index < board.length; index += 1) {
    if (board[index] !== target || seen[index]) continue
    const group = getGroup(board, size, index)
    for (const stone of group.stones) seen[stone] = 1
    if (group.liberties.length === 1) points.add(group.liberties[0])
  }

  return [...points]
}

function opponentThreat(
  board: Uint8Array,
  size: number,
  opponent: Player,
  ko: number | null,
): { captured: number; groupAtari: number } {
  let maxCaptured = 0
  let groupAtari = 0

  for (const point of urgentCapturePoints(board, size, opponent)) {
    const simulation = simulateMove(board, size, opponent, point, ko)
    if (!simulation.legal) continue
    const captured = simulation.captured?.length ?? 0
    if (captured > maxCaptured) {
      maxCaptured = captured
      groupAtari = simulation.ownGroup?.liberties.length === 1 ? captured : 0
    }
  }

  return { captured: maxCaptured, groupAtari }
}

function chooseWeighted(candidates: Candidate[], count: number): Candidate {
  const pool = candidates.slice(0, Math.max(1, count))
  const total = pool.reduce((sum, item) => sum + Math.max(0.1, item.score + 40), 0)
  let ticket = Math.random() * total
  for (const item of pool) {
    ticket -= Math.max(0.1, item.score + 40)
    if (ticket <= 0) return item
  }
  return pool[0]
}

function shouldPass(state: GameState, best: Candidate | undefined): boolean {
  if (!best) return true

  if (state.passStreak === 1) {
    const score = computeScore(state.board, state.size, new Set(), state.komi)
    const own = state.toPlay === BLACK ? score.blackScore : score.whiteScore
    const theirs = state.toPlay === BLACK ? score.whiteScore : score.blackScore
    if (own > theirs + 0.5) return true
  }

  const occupied = state.board.reduce((sum, cell) => sum + (cell === 0 ? 0 : 1), 0)
  const ratio = occupied / state.board.length
  if (ratio > 0.82 && best.score < 6) return true

  return best.score < -18
}

export function chooseAIMove(state: GameState, level: AILevel): AIMove {
  const candidates = legalCandidates(state, level)
  if (candidates.length === 0) return { index: null, score: 0 }

  const best = candidates[0]
  if (shouldPass(state, best)) return { index: null, score: best.score }

  if (level === 'beginner') {
    if (Math.random() < 0.16) {
      const random = candidates[Math.floor(Math.random() * candidates.length)]
      return { index: random.index, score: random.score }
    }
    const chosen = chooseWeighted(candidates, 8)
    return { index: chosen.index, score: chosen.score }
  }

  if (level === 'casual') {
    const chosen = chooseWeighted(candidates, 4)
    return { index: chosen.index, score: chosen.score }
  }

  // Trung cấp: xem trước một nước trả lời có thể bắt quân.
  const top = candidates.slice(0, state.size >= 19 ? 12 : 18)
  let bestChoice = top[0]
  let bestAdjusted = Number.NEGATIVE_INFINITY

  for (const candidate of top) {
    if (!candidate.simulation.board) continue
    const threat = opponentThreat(
      candidate.simulation.board,
      state.size,
      other(state.toPlay),
      candidate.simulation.ko ?? null,
    )
    const adjusted =
      candidate.score - threat.captured * 12 - threat.groupAtari * 5
    if (adjusted > bestAdjusted) {
      bestAdjusted = adjusted
      bestChoice = candidate
    }
  }

  return { index: bestChoice.index, score: bestChoice.score }
}

export function aiLevelLabel(level: AILevel): string {
  if (level === 'beginner') return 'Nhập môn'
  if (level === 'casual') return 'Cơ bản'
  return 'Trung cấp'
}

export function aiLevelDescription(level: AILevel): string {
  if (level === 'beginner') {
    return 'AI thử nhiều nước, đôi khi mắc lỗi — phù hợp để làm quen.'
  }
  if (level === 'casual') {
    return 'AI biết bắt quân, cứu quân và giữ thế cân bằng.'
  }
  return 'AI nhìn trước một nước trả lời và trừng phạt sai lầm.'
}

export const AI_LEVELS: { id: AILevel; label: string; description: string }[] = [
  {
    id: 'beginner',
    label: 'Nhập môn',
    description: 'Nhẹ nhàng, nhiều bàn thắng đầu tiên.',
  },
  {
    id: 'casual',
    label: 'Cơ bản',
    description: 'Biết bắt quân và giữ lãnh thổ.',
  },
  {
    id: 'intermediate',
    label: 'Trung cấp',
    description: 'Nhìn trước một nước, ít sai lầm hơn.',
  },
]

export { WHITE }
