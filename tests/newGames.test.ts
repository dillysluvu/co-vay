import { describe, expect, it } from 'vitest'
import {
  OTHELLO_BLACK,
  OTHELLO_WHITE,
  applyOthelloMove,
  chooseOthelloMove,
  countDiscs,
  createOthelloBoard,
  indexOf as oIdx,
  legalMoves as othelloLegal,
} from '../src/lib/othello'
import {
  allLegalMoves as checkersLegal,
  applyInteractiveStep,
  chooseCheckersMove,
  createCheckersBoard,
  indexOf as cIdx,
  type CheckersBoard,
} from '../src/lib/checkers'
import {
  applyCoUpMove,
  chooseCoUpMove,
  coUpGameResult,
  createCoUpBoard,
  indexOf as cuIdx,
  legalCoUpMovesFrom,
  type CoUpBoard,
} from '../src/lib/coup'
import {
  applyJanggiMove,
  chooseJanggiMove,
  createJanggiBoard,
  indexOf as jgIdx,
  janggiGameResult,
  legalJanggiMovesFrom,
  type JgBoard,
} from '../src/lib/janggi'

describe('Othello engine', () => {
  it('khởi tạo 4 quân tâm bàn với 4 nước đi hợp lệ cho Đen', () => {
    const board = createOthelloBoard()
    expect(countDiscs(board)).toEqual({ black: 2, white: 2, empty: 60 })
    const moves = othelloLegal(board, OTHELLO_BLACK)
    expect(moves).toHaveLength(4)
    const applied = applyOthelloMove(board, oIdx(2, 3), OTHELLO_BLACK)
    expect(applied).not.toBeNull()
    expect(applied!.flipped).toEqual([oIdx(3, 3)])
    expect(countDiscs(applied!.board)).toEqual({ black: 4, white: 1, empty: 59 })
  })

  it('AI chọn góc khi góc trống hợp lệ', () => {
    const board = new Int8Array(64)
    board[oIdx(1, 0)] = OTHELLO_WHITE
    board[oIdx(2, 0)] = OTHELLO_BLACK
    board[oIdx(3, 3)] = OTHELLO_WHITE
    board[oIdx(4, 3)] = OTHELLO_BLACK
    board[oIdx(3, 4)] = OTHELLO_BLACK
    board[oIdx(4, 4)] = OTHELLO_WHITE
    board[oIdx(5, 5)] = OTHELLO_WHITE
    board[oIdx(5, 4)] = OTHELLO_WHITE
    board[oIdx(4, 5)] = OTHELLO_WHITE
    board[oIdx(6, 5)] = OTHELLO_WHITE
    expect(chooseOthelloMove(board, OTHELLO_BLACK, 'hard')).toBe(oIdx(0, 0))
  })
})

describe('Cờ Đam (Checkers) engine', () => {
  it('khởi tạo 12 quân mỗi bên và ép nhảy liên hoàn bắt buộc', () => {
    const start = createCheckersBoard()
    expect(start.filter((p) => p?.color === 'r')).toHaveLength(12)
    expect(start.filter((p) => p?.color === 'w')).toHaveLength(12)

    const b: CheckersBoard = Array(64).fill(null)
    b[cIdx(1, 6)] = { color: 'r', king: false }
    b[cIdx(2, 5)] = { color: 'w', king: false }
    b[cIdx(4, 3)] = { color: 'w', king: false }

    const moves = checkersLegal(b, 'r')
    expect(moves).toHaveLength(1)
    expect(moves[0].captures).toEqual([cIdx(2, 5), cIdx(4, 3)])
    expect(moves[0].to).toBe(cIdx(5, 2))

    const step1 = applyInteractiveStep(b, cIdx(1, 6), cIdx(3, 4), cIdx(2, 5))
    expect(step1.mustContinue).toBe(true)
    const step2 = applyInteractiveStep(step1.board, cIdx(3, 4), cIdx(5, 2), cIdx(4, 3))
    expect(step2.mustContinue).toBe(false)
    expect(chooseCheckersMove(b, 'r', 'medium')?.to).toBe(cIdx(5, 2))
  })
})

describe('Cờ Úp engine', () => {
  it('khởi tạo đúng 2 tướng ngửa, 30 quân úp và lật mặt sau nước đi đầu', () => {
    const board = createCoUpBoard()
    const hidden = board.filter((p) => p?.hidden)
    const visible = board.filter((p) => p && !p.hidden)
    expect(hidden).toHaveLength(30)
    expect(visible).toHaveLength(2)

    // Quân úp ở vị trí Tốt đỏ (0,6) tiến lên (0,5) và lật ngửa
    const moves = legalCoUpMovesFrom(board, cuIdx(0, 6))
    expect(moves).toContain(cuIdx(0, 5))
    const { board: next, move } = applyCoUpMove(board, cuIdx(0, 6), cuIdx(0, 5))
    expect(move.revealed).toBe(true)
    expect(next[cuIdx(0, 5)]?.hidden).toBe(false)
  })

  it('cho phép Tượng đã lật qua sông và Sĩ đã lật rời cung chiếu bí', () => {
    const b: CoUpBoard = Array(90).fill(null)
    b[cuIdx(4, 0)] = { color: 'b', actual: 'k', hidden: false, slot: 'k' }
    b[cuIdx(3, 0)] = { color: 'b', actual: 'h', hidden: false, slot: 'a' }
    b[cuIdx(5, 0)] = { color: 'b', actual: 'h', hidden: false, slot: 'a' }
    b[cuIdx(5, 9)] = { color: 'r', actual: 'k', hidden: false, slot: 'k' }
    b[cuIdx(5, 2)] = { color: 'r', actual: 'a', hidden: false, slot: 'p' }
    b[cuIdx(0, 1)] = { color: 'r', actual: 'r', hidden: false, slot: 'r' }

    const { board: mated } = applyCoUpMove(b, cuIdx(0, 1), cuIdx(4, 1))
    expect(coUpGameResult(mated, 'b')).toEqual({ winner: 'r', reason: 'checkmate' })
    expect(chooseCoUpMove(b, 'r', 'casual')).not.toBeNull()
  })
})

describe('Janggi engine', () => {
  it('áp dụng đúng luật Pháo cần ngòi không phải Pháo và Tượng đi 1 thẳng + 2 chéo', () => {
    const start = createJanggiBoard()
    expect(start.filter((p) => p?.color === 'c')).toHaveLength(16)
    expect(start.filter((p) => p?.color === 'h')).toHaveLength(16)

    const b: JgBoard = Array(90).fill(null)
    b[jgIdx(4, 1)] = { color: 'h', type: 'k' }
    b[jgIdx(4, 8)] = { color: 'c', type: 'k' }
    b[jgIdx(1, 7)] = { color: 'c', type: 'c' }
    b[jgIdx(1, 5)] = { color: 'c', type: 'p' }
    b[jgIdx(1, 2)] = { color: 'h', type: 'r' }
    b[jgIdx(2, 6)] = { color: 'c', type: 'e' }

    // Pháo nhảy qua Tốt (1,5) ăn Xe (1,2)
    expect(legalJanggiMovesFrom(b, jgIdx(1, 7))).toContain(jgIdx(1, 2))
    // Tượng từ (2,6) nhảy 1 thẳng + 2 chéo tới (4,3)
    expect(legalJanggiMovesFrom(b, jgIdx(2, 6))).toContain(jgIdx(4, 3))
  })

  it('nhận diện chiếu bí bằng Song Xe + Tốt và AI tìm nước đi hợp lệ', () => {
    const b: JgBoard = Array(90).fill(null)
    b[jgIdx(3, 0)] = { color: 'h', type: 'k' }
    b[jgIdx(8, 5)] = { color: 'h', type: 'p' }
    b[jgIdx(4, 8)] = { color: 'c', type: 'k' }
    b[jgIdx(4, 2)] = { color: 'c', type: 'r' }
    b[jgIdx(2, 1)] = { color: 'c', type: 'p' }
    b[jgIdx(0, 1)] = { color: 'c', type: 'r' }

    const mated = applyJanggiMove(b, jgIdx(0, 1), jgIdx(0, 0))
    expect(janggiGameResult(mated, 'h')).toEqual({ winner: 'c', reason: 'checkmate' })
    const aiMove = chooseJanggiMove(b, 'c', 'medium')
    expect(aiMove).not.toBeNull()
    const afterAi = applyJanggiMove(b, aiMove!.from, aiMove!.to)
    expect(janggiGameResult(afterAi, 'h')).toEqual({ winner: 'c', reason: 'checkmate' })
  })
})
