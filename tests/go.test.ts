import { describe, expect, it } from 'vitest'
import {
  BLACK,
  WHITE,
  computeScore,
  createGame,
  finishScoring,
  getGroup,
  indexOf,
  neighbors,
  passTurn,
  playMove,
  pointLabel,
  resign,
  simulateMove,
  territoryOwners,
  toggleDeadGroup,
  undo,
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

describe('tọa độ và bàn cờ', () => {
  it('đặt tên giao điểm và bỏ qua chữ I', () => {
    expect(pointLabel(9, indexOf(9, 0, 0))).toBe('A9')
    expect(pointLabel(9, indexOf(9, 8, 0))).toBe('J9')
    expect(pointLabel(19, indexOf(19, 8, 0))).toBe('J19')
    expect(pointLabel(19, indexOf(19, 18, 18))).toBe('T1')
  })

  it('tính đúng số giao điểm lân cận', () => {
    expect(neighbors(9, indexOf(9, 0, 0)).sort((a, b) => a - b)).toEqual([
      indexOf(9, 1, 0),
      indexOf(9, 0, 1),
    ].sort((a, b) => a - b))
    expect(neighbors(9, indexOf(9, 4, 4))).toHaveLength(4)
    expect(neighbors(9, indexOf(9, 0, 4))).toHaveLength(3)
  })

  it('tạo thế cờ từ danh sách quân có sẵn', () => {
    const game = createGame(9, {
      setup: setup(9, [
        [2, 2, BLACK],
        [6, 6, WHITE],
      ]),
      toPlay: WHITE,
      komi: 7.5,
    })
    expect(game.board[indexOf(9, 2, 2)]).toBe(BLACK)
    expect(game.board[indexOf(9, 6, 6)]).toBe(WHITE)
    expect(game.toPlay).toBe(WHITE)
    expect(game.komi).toBe(7.5)
  })
})

describe('khí và bắt quân', () => {
  it('gộp các quân cùng màu thành một nhóm và chia sẻ khí', () => {
    const game = createGame(9, {
      setup: setup(9, [
        [2, 2, BLACK],
        [3, 2, BLACK],
      ]),
    })
    const group = getGroup(game.board, 9, indexOf(9, 2, 2))
    expect(group.stones).toHaveLength(2)
    expect(group.liberties).toHaveLength(6)
  })

  it('bắt cả nhóm khi bịt khí cuối cùng', () => {
    const game = createGame(9, {
      setup: setup(9, [
        [0, 0, BLACK],
        [1, 0, BLACK],
        [0, 1, WHITE],
        [1, 1, WHITE],
      ]),
      toPlay: WHITE,
    })
    const result = playMove(game, indexOf(9, 2, 0))
    expect(result.ok).toBe(true)
    expect(result.captured).toHaveLength(2)
    expect(result.state.board[indexOf(9, 0, 0)]).toBe(0)
    expect(result.state.board[indexOf(9, 1, 0)]).toBe(0)
    expect(result.state.captures[WHITE]).toBe(2)
  })

  it('không cho đi nước tự sát', () => {
    const game = createGame(9, {
      setup: setup(9, [
        [0, 1, WHITE],
        [1, 0, WHITE],
      ]),
      toPlay: BLACK,
    })
    const simulation = simulateMove(
      game.board,
      9,
      BLACK,
      indexOf(9, 0, 0),
      null,
    )
    expect(simulation.legal).toBe(false)
    expect(simulation.reason).toContain('tự sát')

    const result = playMove(game, indexOf(9, 0, 0))
    expect(result.ok).toBe(false)
    expect(result.state.board[indexOf(9, 0, 0)]).toBe(0)
  })

  it('cho phép nước không còn khí nếu đồng thời bắt được quân', () => {
    const game = createGame(9, {
      setup: setup(9, [
        [0, 1, BLACK],
        [1, 0, BLACK],
        [1, 1, WHITE],
        [0, 2, WHITE],
        [2, 0, WHITE],
      ]),
      toPlay: WHITE,
    })
    const result = playMove(game, indexOf(9, 0, 0))
    expect(result.ok).toBe(true)
    expect(result.captured).toHaveLength(2)
    expect(result.state.board[indexOf(9, 0, 0)]).toBe(WHITE)
  })
})

describe('luật ko', () => {
  const koSetup = setup(9, [
    [4, 4, BLACK],
    [5, 3, BLACK],
    [6, 4, BLACK],
    [5, 5, BLACK],
    [3, 4, WHITE],
    [4, 3, WHITE],
    [4, 5, WHITE],
  ])

  it('đánh dấu điểm ko và cấm bắt lại ngay', () => {
    const game = createGame(9, { setup: koSetup, toPlay: WHITE })
    const capture = playMove(game, indexOf(9, 5, 4))
    expect(capture.ok).toBe(true)
    expect(capture.captured).toEqual([indexOf(9, 4, 4)])
    expect(capture.state.ko).toBe(indexOf(9, 4, 4))

    const recapture = playMove(capture.state, indexOf(9, 4, 4))
    expect(recapture.ok).toBe(false)
    expect(recapture.error).toContain('ko')
  })

  it('cho phép bắt lại sau khi hai bên đi nơi khác', () => {
    const game = createGame(9, { setup: koSetup, toPlay: WHITE })
    const capture = playMove(game, indexOf(9, 5, 4))
    expect(capture.ok).toBe(true)

    const blackElsewhere = playMove(capture.state, indexOf(9, 0, 0))
    expect(blackElsewhere.ok).toBe(true)
    const whiteElsewhere = playMove(blackElsewhere.state, indexOf(9, 8, 8))
    expect(whiteElsewhere.ok).toBe(true)

    const recapture = playMove(whiteElsewhere.state, indexOf(9, 4, 4))
    expect(recapture.ok).toBe(true)
    expect(recapture.captured).toEqual([indexOf(9, 5, 4)])
  })
})

describe('bỏ lượt và kết thúc', () => {
  it('hai lần bỏ lượt liên tiếp chuyển sang đếm điểm', () => {
    let game = createGame(9)
    game = passTurn(game).state
    expect(game.phase).toBe('playing')
    game = passTurn(game).state
    expect(game.phase).toBe('scoring')
  })

  it('đầu hàng kết thúc ván và trao chiến thắng cho đối phương', () => {
    const game = resign(createGame(9), BLACK)
    expect(game.phase).toBe('finished')
    expect(game.result?.reason).toBe('resign')
    expect(game.result?.winner).toBe(WHITE)
  })
})

describe('tính điểm', () => {
  const fullSetup = setup(3, [
    [0, 0, BLACK],
    [1, 0, BLACK],
    [2, 0, BLACK],
    [0, 1, BLACK],
    [2, 1, BLACK],
    [0, 2, BLACK],
    [1, 2, BLACK],
    [2, 2, BLACK],
    [1, 1, WHITE],
  ])

  it('đếm quân và lãnh thổ theo cách tính khu vực', () => {
    const game = createGame(3, { setup: fullSetup, komi: 0 })
    const score = computeScore(game.board, 3, new Set(), 0)
    expect(score.blackStones).toBe(8)
    expect(score.whiteStones).toBe(1)
    expect(score.blackTerritory).toBe(0)
    expect(score.whiteTerritory).toBe(0)
    expect(score.blackScore).toBe(8)
    expect(score.whiteScore).toBe(1)
    expect(score.winner).toBe(BLACK)
    expect(score.margin).toBe(7)
  })

  it('quân chết được bỏ khỏi bàn và biến thành lãnh thổ', () => {
    const game = createGame(3, { setup: fullSetup, komi: 0 })
    const dead = new Set([indexOf(3, 1, 1)])
    const score = computeScore(game.board, 3, dead, 0)
    expect(score.whiteStones).toBe(0)
    expect(score.blackTerritory).toBe(1)
    expect(score.blackScore).toBe(9)
    expect(score.whiteScore).toBe(0)
  })

  it('cộng komi cho trắng', () => {
    const game = createGame(9, { komi: 6.5 })
    const score = computeScore(game.board, 9, new Set(), 6.5)
    expect(score.blackScore).toBe(0)
    expect(score.whiteScore).toBe(6.5)
    expect(score.winner).toBe(WHITE)
  })

  it('chỉ tô lãnh thổ thuộc về một màu', () => {
    const stones: [number, number, Player][] = []
    for (let row = 0; row < 5; row += 1) {
      stones.push([0, row, BLACK], [3, row, BLACK], [4, row, WHITE])
    }
    const game = createGame(5, { setup: setup(5, stones) })
    const owners = territoryOwners(game.board, 5)
    for (let row = 0; row < 5; row += 1) {
      expect(owners[indexOf(5, 1, row)]).toBe(BLACK)
      expect(owners[indexOf(5, 2, row)]).toBe(BLACK)
    }
    expect(owners[indexOf(5, 0, 0)]).toBe(0)
  })

  it('chốt kết quả và lưu vào game state', () => {
    let game = createGame(3, { setup: fullSetup, komi: 0 })
    game = passTurn(game).state
    game = passTurn(game).state
    expect(game.phase).toBe('scoring')

    const finished = finishScoring(game, new Set())
    expect(finished.phase).toBe('finished')
    expect(finished.result?.reason).toBe('score')
    expect(finished.result?.winner).toBe(BLACK)
    expect(finished.result?.blackScore).toBe(8)
    expect(finished.result?.whiteScore).toBe(1)
  })
})

describe('hoàn tác và đánh dấu quân chết', () => {
  it('hoàn tác trả bàn cờ về trạng thái trước nước đi', () => {
    const game = createGame(9)
    const result = playMove(game, indexOf(9, 2, 2))
    expect(result.ok).toBe(true)

    const restored = undo(result.state)
    expect(restored).not.toBeNull()
    expect(restored?.board[indexOf(9, 2, 2)]).toBe(0)
    expect(restored?.toPlay).toBe(BLACK)
    expect(restored?.moveNumber).toBe(0)
    expect(restored?.history).toHaveLength(0)
  })

  it('đánh dấu và bỏ đánh dấu cả nhóm quân chết', () => {
    const game = createGame(9, {
      setup: setup(9, [
        [2, 2, WHITE],
        [3, 2, WHITE],
      ]),
    })
    const dead = toggleDeadGroup(game.board, 9, indexOf(9, 2, 2), new Set())
    expect(dead.size).toBe(2)
    expect(dead.has(indexOf(9, 3, 2))).toBe(true)

    const revived = toggleDeadGroup(
      game.board,
      9,
      indexOf(9, 3, 2),
      dead,
    )
    expect(revived.size).toBe(0)
  })
})
