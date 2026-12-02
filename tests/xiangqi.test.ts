import { describe, expect, it } from 'vitest'
import {
  XQ_H,
  XQ_W,
  chooseXiangqiMove,
  createXiangqiBoard,
  indexOf,
  legalMovesFrom,
  type XqBoard,
  type XqColor,
  type XqPieceType,
} from '../src/lib/xiangqi'

function emptyBoard(): XqBoard {
  return Array.from({ length: XQ_W * XQ_H }, () => null)
}

function place(
  board: XqBoard,
  x: number,
  y: number,
  color: XqColor,
  type: XqPieceType,
) {
  board[indexOf(x, y)] = { color, type }
}

describe('cờ tướng — luật di chuyển', () => {
  it('dựng đúng thế cờ ban đầu với 32 quân', () => {
    const board = createXiangqiBoard()
    expect(board.filter(Boolean)).toHaveLength(32)
    expect(board[indexOf(4, 9)]).toMatchObject({ color: 'r', type: 'k' })
    expect(board[indexOf(4, 0)]).toMatchObject({ color: 'b', type: 'k' })
    expect(board[indexOf(1, 7)]).toMatchObject({ color: 'r', type: 'c' })
  })

  it('mã bị chặn chân thì không đi được hướng đó', () => {
    const board = emptyBoard()
    place(board, 3, 9, 'r', 'k')
    place(board, 5, 0, 'b', 'k')
    place(board, 4, 4, 'r', 'h')
    place(board, 4, 3, 'r', 'p')

    const moves = legalMovesFrom(board, indexOf(4, 4))
    expect(moves).not.toContain(indexOf(3, 2))
    expect(moves).not.toContain(indexOf(5, 2))
    expect(moves).toContain(indexOf(3, 6))
    expect(moves).toContain(indexOf(5, 6))
  })

  it('tượng đỏ không được qua sông', () => {
    const board = emptyBoard()
    place(board, 3, 9, 'r', 'k')
    place(board, 5, 0, 'b', 'k')
    place(board, 2, 5, 'r', 'e')

    const moves = legalMovesFrom(board, indexOf(2, 5))
    expect(moves.every((index) => Math.floor(index / XQ_W) >= 5)).toBe(true)
    expect(moves).toContain(indexOf(0, 7))
    expect(moves).toContain(indexOf(4, 7))
  })

  it('pháo cần đúng một ngòi để bắt quân', () => {
    const board = emptyBoard()
    place(board, 3, 9, 'r', 'k')
    place(board, 5, 0, 'b', 'k')
    place(board, 4, 7, 'r', 'c')
    place(board, 4, 5, 'r', 'p')
    place(board, 4, 1, 'b', 'r')

    const withScreen = legalMovesFrom(board, indexOf(4, 7))
    expect(withScreen).toContain(indexOf(4, 1))

    board[indexOf(4, 5)] = null
    const withoutScreen = legalMovesFrom(board, indexOf(4, 7))
    expect(withoutScreen).not.toContain(indexOf(4, 1))
  })

  it('hai tướng không được đối mặt', () => {
    const board = emptyBoard()
    place(board, 4, 9, 'r', 'k')
    place(board, 4, 0, 'b', 'k')

    const moves = legalMovesFrom(board, indexOf(4, 9))
    expect(moves).not.toContain(indexOf(4, 8))
    expect(moves).toContain(indexOf(3, 9))
    expect(moves).toContain(indexOf(5, 9))
  })

  it('AI chọn nước hợp lệ ở thế ban đầu', () => {
    const board = createXiangqiBoard()
    const move = chooseXiangqiMove(board, 'r', 'beginner')
    expect(move).not.toBeNull()
    expect(legalMovesFrom(board, move!.from)).toContain(move!.to)
  })
})
