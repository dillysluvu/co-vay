import { describe, expect, it } from 'vitest'
import { chooseAIMove } from '../src/lib/ai'
import {
  BLACK,
  WHITE,
  createGame,
  indexOf,
  simulateMove,
  type Player,
  type SetupStone,
} from '../src/lib/go'

const setup = (
  size: number,
  stones: [number, number, Player][],
): SetupStone[] =>
  stones.map(([col, row, color]) => ({
    index: indexOf(size, col, row),
    color,
  }))

describe('AI', () => {
  it('chọn nước hợp lệ trên bàn trống', () => {
    const game = createGame(9)
    for (const level of ['beginner', 'casual', 'intermediate'] as const) {
      const move = chooseAIMove(game, level)
      if (move.index !== null) {
        const simulation = simulateMove(
          game.board,
          9,
          game.toPlay,
          move.index,
          game.ko,
        )
        expect(simulation.legal).toBe(true)
      }
    }
  })

  it('ưu tiên bắt nhóm đối phương đang bị siết', () => {
    const game = createGame(9, {
      setup: setup(9, [
        [0, 0, BLACK],
        [1, 0, BLACK],
        [0, 1, WHITE],
        [1, 1, WHITE],
      ]),
      toPlay: WHITE,
    })
    const move = chooseAIMove(game, 'intermediate')
    expect(move.index).toBe(indexOf(9, 2, 0))
  })
})
