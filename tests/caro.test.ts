import { describe, expect, it } from 'vitest'
import {
  BLACK,
  WHITE,
  applyMove,
  checkWinner,
  chooseCaroMove,
  createCaroBoard,
  findWinLine,
  indexOf,
  undoMove,
} from '../src/lib/caro'

function play(
  points: Array<[number, number]>,
  player: typeof BLACK | typeof WHITE,
  board = createCaroBoard(),
) {
  let next = board
  for (const [x, y] of points) {
    next = applyMove(next, indexOf(x, y), player)
  }
  return next
}

describe('caro — luật thắng', () => {
  it('nhận đường năm quân ngang', () => {
    const board = play(
      [
        [3, 7],
        [4, 7],
        [5, 7],
        [6, 7],
        [7, 7],
      ],
      BLACK,
    )
    const win = checkWinner(board, indexOf(7, 7))
    expect(win).not.toBeNull()
    expect(win?.winner).toBe(BLACK)
    expect(win?.line).toHaveLength(5)
  })

  it('nhận đường chéo và cho phép ăn hơn năm quân', () => {
    const board = play(
      [
        [2, 2],
        [3, 3],
        [4, 4],
        [5, 5],
        [6, 6],
        [7, 7],
      ],
      WHITE,
    )
    const win = checkWinner(board, indexOf(7, 7))
    expect(win?.winner).toBe(WHITE)
    expect(win?.line.length).toBeGreaterThanOrEqual(5)
    expect(findWinLine(board, indexOf(4, 4), WHITE)).toHaveLength(6)
  })

  it('không báo thắng khi mới có bốn quân', () => {
    const board = play(
      [
        [0, 0],
        [1, 0],
        [2, 0],
        [3, 0],
      ],
      BLACK,
    )
    expect(checkWinner(board, indexOf(3, 0))).toBeNull()
  })

  it('hoàn tác trả ô về trống', () => {
    const board = applyMove(createCaroBoard(), indexOf(7, 7), BLACK)
    expect(board[indexOf(7, 7)]).toBe(BLACK)
    expect(undoMove(board, indexOf(7, 7))[indexOf(7, 7)]).toBe(0)
  })

  it('AI chọn nước hợp lệ trên bàn trống', () => {
    const board = createCaroBoard()
    for (const level of ['beginner', 'casual', 'intermediate'] as const) {
      const move = chooseCaroMove(board, BLACK, level)
      expect(move).not.toBeNull()
      expect(board[move!]).toBe(0)
    }
  })
})
