import { describe, expect, it } from 'vitest'
import {
  applyShogiMove,
  createShogiPosition,
  gameResult,
  indexOf,
  legalDropSquares,
  movesFrom,
  positionKey,
  type ShogiBaseType,
  type ShogiBoard,
  type ShogiColor,
  type ShogiPosition,
} from '../src/lib/shogi'

function emptyPosition(
  pieces: Array<{
    x: number
    y: number
    color: ShogiColor
    type: ShogiBaseType
    promoted?: boolean
  }>,
  options: {
    turn?: ShogiColor
    handsB?: Partial<Record<'r' | 'b' | 'g' | 's' | 'n' | 'l' | 'p', number>>
  } = {},
): ShogiPosition {
  const board = Array.from({ length: 81 }, () => null) as ShogiBoard
  for (const item of pieces) {
    board[indexOf(item.x, item.y)] = {
      color: item.color,
      type: item.type,
      promoted: item.promoted ?? false,
    }
  }
  return {
    board,
    hands: { b: { ...options.handsB }, w: {} },
    turn: options.turn ?? 'b',
  }
}

describe('shogi — bàn cờ và nước đi', () => {
  it('dựng đúng thế cờ ban đầu', () => {
    const position = createShogiPosition()
    expect(position.turn).toBe('b')
    expect(position.board.filter(Boolean)).toHaveLength(40)
    expect(position.board[indexOf(4, 8)]).toMatchObject({
      color: 'b',
      type: 'k',
    })
    expect(position.board[indexOf(4, 0)]).toMatchObject({
      color: 'w',
      type: 'k',
    })
    expect(
      movesFrom(position, indexOf(2, 6)).some(
        (move) => move.to === indexOf(2, 5),
      ),
    ).toBe(true)
  })

  it('bạc đi chéo và kim không lùi chéo', () => {
    const position = emptyPosition([
      { x: 4, y: 8, color: 'b', type: 'k' },
      { x: 4, y: 0, color: 'w', type: 'k' },
      { x: 4, y: 4, color: 'b', type: 's' },
      { x: 2, y: 4, color: 'b', type: 'g' },
    ])
    const silverTargets = movesFrom(position, indexOf(4, 4)).map(
      (move) => move.to,
    )
    expect(silverTargets).toContain(indexOf(3, 3))
    expect(silverTargets).toContain(indexOf(5, 3))
    expect(silverTargets).toContain(indexOf(3, 5))
    expect(silverTargets).toContain(indexOf(4, 3))
    expect(silverTargets).not.toContain(indexOf(3, 4))
    expect(silverTargets).not.toContain(indexOf(4, 5))

    const goldTargets = movesFrom(position, indexOf(2, 4)).map(
      (move) => move.to,
    )
    expect(goldTargets).toContain(indexOf(1, 4))
    expect(goldTargets).toContain(indexOf(2, 5))
    expect(goldTargets).not.toContain(indexOf(1, 5))
  })

  it('cho phép hoặc từ chối phong cấp, nhưng bắt buộc ở hàng cuối', () => {
    const optional = emptyPosition([
      { x: 4, y: 8, color: 'b', type: 'k' },
      { x: 0, y: 0, color: 'w', type: 'k' },
      { x: 4, y: 3, color: 'b', type: 'p' },
    ])
    const options = movesFrom(optional, indexOf(4, 3)).filter(
      (move) => move.to === indexOf(4, 2),
    )
    expect(options.map((move) => move.promote).sort()).toEqual([false, true])

    const forced = emptyPosition([
      { x: 4, y: 8, color: 'b', type: 'k' },
      { x: 0, y: 0, color: 'w', type: 'k' },
      { x: 4, y: 1, color: 'b', type: 'p' },
    ])
    const forcedOptions = movesFrom(forced, indexOf(4, 1)).filter(
      (move) => move.to === indexOf(4, 0),
    )
    expect(forcedOptions).toHaveLength(1)
    expect(forcedOptions[0].promote).toBe(true)
  })

  it('cấm hai tốt cùng cột khi thả quân', () => {
    const position = emptyPosition(
      [
        { x: 4, y: 8, color: 'b', type: 'k' },
        { x: 4, y: 0, color: 'w', type: 'k' },
        { x: 4, y: 6, color: 'b', type: 'p' },
      ],
      { handsB: { p: 1 } },
    )
    const drops = legalDropSquares(position, 'p')
    expect(drops.some((to) => to % 9 === 4)).toBe(false)
    expect(drops).toContain(indexOf(3, 4))
  })

  it('cấm thả tốt để chiếu hết ngay (uchifuzume)', () => {
    const position = emptyPosition(
      [
        { x: 0, y: 8, color: 'b', type: 'k' },
        { x: 4, y: 0, color: 'w', type: 'k' },
        { x: 4, y: 2, color: 'b', type: 'g' },
        { x: 3, y: 1, color: 'b', type: 'r' },
        { x: 5, y: 1, color: 'b', type: 'r' },
      ],
      { handsB: { p: 1 } },
    )
    const drops = legalDropSquares(position, 'p')
    expect(drops).not.toContain(indexOf(4, 1))
    expect(drops).toContain(indexOf(4, 4))
  })

  it('quân bị bắt mất phong cấp và vào tay người bắt', () => {
    const position = emptyPosition([
      { x: 0, y: 8, color: 'b', type: 'k' },
      { x: 0, y: 0, color: 'w', type: 'k' },
      { x: 4, y: 4, color: 'b', type: 'r' },
      { x: 4, y: 1, color: 'w', type: 'b', promoted: true },
    ])
    const move = movesFrom(position, indexOf(4, 4)).find(
      (item) => item.to === indexOf(4, 1),
    )
    expect(move).toBeDefined()
    const next = applyShogiMove(position, move!)
    expect(next.hands.b.b).toBe(1)
    expect(next.hands.b.r).toBeUndefined()
    expect(next.board[indexOf(4, 1)]?.promoted).toBe(false)
  })

  it('phát hiện chiếu hết bằng kim được xe bảo vệ', () => {
    const position = emptyPosition([
      { x: 4, y: 0, color: 'w', type: 'k' },
      { x: 0, y: 8, color: 'b', type: 'k' },
      { x: 4, y: 2, color: 'b', type: 'g' },
      { x: 3, y: 1, color: 'b', type: 'r' },
    ])
    const move = movesFrom(position, indexOf(4, 2)).find(
      (item) => item.to === indexOf(4, 1),
    )
    expect(move).toBeDefined()
    const next = applyShogiMove(position, move!)
    const result = gameResult(next)
    expect(result.over).toBe(true)
    expect(result.winner).toBe('b')
    expect(result.reason).toBe('checkmate')
  })

  it('khóa thế cờ thay đổi sau mỗi nước', () => {
    const position = createShogiPosition()
    const move = movesFrom(position, indexOf(2, 6))[0]
    const next = applyShogiMove(position, move)
    expect(positionKey(next)).not.toBe(positionKey(position))
  })
})
