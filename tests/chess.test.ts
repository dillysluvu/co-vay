import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { chooseChessMove } from '../src/lib/chessAI'

describe('cờ vua — luật và AI', () => {
  it('thế cờ ban đầu có 20 nước hợp lệ', () => {
    const game = new Chess()
    expect(game.moves()).toHaveLength(20)
    expect(game.isGameOver()).toBe(false)
  })

  it('phát hiện chiếu hết bằng Fool’s Mate', () => {
    const game = new Chess()
    for (const move of ['f3', 'e5', 'g4', 'Qh4#']) {
      game.move(move)
    }
    expect(game.isCheckmate()).toBe(true)
    expect(game.isGameOver()).toBe(true)
  })

  it('AI chọn nước đi hợp lệ', () => {
    const game = new Chess()
    const move = chooseChessMove(game, 'beginner')
    expect(move).not.toBeNull()
    const legal = game.moves({ verbose: true }).map((item) => item.san)
    expect(legal).toContain(move)
  })

  it('không trả nước đi khi ván đã kết thúc', () => {
    const game = new Chess()
    for (const move of ['f3', 'e5', 'g4', 'Qh4#']) {
      game.move(move)
    }
    expect(chooseChessMove(game, 'beginner')).toBeNull()
  })
})
