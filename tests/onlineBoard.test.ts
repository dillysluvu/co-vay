import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import {
  BOARD_GAME_PREFIX,
  applyBoardAction,
  boardFinished,
  boardKindForCode,
  boardResultText,
  createBoardSnapshot,
  turnActor,
} from '../src/lib/onlineBoard'
import { makeRoomCode, normalizeRoomCode } from '../src/lib/online'
import { legalMovesFrom } from '../src/lib/xiangqi'
import { legalDropSquares, movesFrom } from '../src/lib/shogi'

describe('online board snapshots', () => {
  it('creates the right initial turn for each game', () => {
    const caro = createBoardSnapshot('caro')
    const chess = createBoardSnapshot('chess')
    const xiangqi = createBoardSnapshot('xiangqi')
    const shogi = createBoardSnapshot('shogi')

    expect(turnActor(caro)).toBe('host')
    expect(turnActor(chess)).toBe('host')
    expect(turnActor(xiangqi)).toBe('host')
    expect(turnActor(shogi)).toBe('host')
    expect(caro.kind === 'caro' && caro.board).toHaveLength(225)
    expect(chess.kind === 'chess' && chess.fen).toContain(' w ')
    expect(xiangqi.kind === 'xiangqi' && xiangqi.board).toHaveLength(90)
    expect(shogi.kind === 'shogi' && shogi.position.board).toHaveLength(81)
  })

  it('maps room-code prefixes to games', () => {
    expect(BOARD_GAME_PREFIX).toEqual({
      caro: 'C',
      chess: 'V',
      xiangqi: 'T',
      shogi: 'S',
      coup: 'U',
      othello: 'O',
      checkers: 'D',
      janggi: 'J',
    })
    expect(boardKindForCode('CABCDEF')).toBe('caro')
    expect(boardKindForCode('VABCDEF')).toBe('chess')
    expect(boardKindForCode('TABCDEF')).toBe('xiangqi')
    expect(boardKindForCode('SABCDEF')).toBe('shogi')
    expect(boardKindForCode('UABCDEF')).toBe('coup')
    expect(boardKindForCode('OABCDEF')).toBe('othello')
    expect(boardKindForCode('DABCDEF')).toBe('checkers')
    expect(boardKindForCode('JABCDEF')).toBe('janggi')
    expect(boardKindForCode('HABCDEF')).toBeNull()

    for (const kind of [
      'caro',
      'chess',
      'xiangqi',
      'shogi',
      'coup',
      'othello',
      'checkers',
      'janggi',
    ] as const) {
      const code = makeRoomCode(kind)
      expect(code).toHaveLength(7)
      expect(code.charAt(0)).toBe(BOARD_GAME_PREFIX[kind])
      expect(normalizeRoomCode(code)).toBe(code)
    }
  })
})

describe('online board actions', () => {
  it('plays caro in alternating turns and rejects the wrong side', () => {
    const state = createBoardSnapshot('caro')
    const hostMove = applyBoardAction(state, { kind: 'place', index: 112 }, 'host')
    expect('state' in hostMove).toBe(true)
    if (!('state' in hostMove)) return
    expect(turnActor(hostMove.state)).toBe('guest')

    const wrongTurn = applyBoardAction(
      hostMove.state,
      { kind: 'place', index: 113 },
      'host',
    )
    expect(wrongTurn).toEqual({ error: 'Chưa đến lượt của bạn.' })

    const guestMove = applyBoardAction(
      hostMove.state,
      { kind: 'place', index: 113 },
      'guest',
    )
    expect('state' in guestMove).toBe(true)
    if (!('state' in guestMove) || guestMove.state.kind !== 'caro') return
    expect(guestMove.state.history).toHaveLength(2)
    expect(turnActor(guestMove.state)).toBe('host')
  })

  it('plays a chess opening from both sides', () => {
    const state = createBoardSnapshot('chess')
    const hostMove = applyBoardAction(
      state,
      { kind: 'chess-move', from: 'e2', to: 'e4' },
      'host',
    )
    expect('state' in hostMove).toBe(true)
    if (!('state' in hostMove) || hostMove.state.kind !== 'chess') return
    expect(hostMove.state.history[0].san).toBe('e4')
    expect(hostMove.state.turn).toBe('b')

    const guestMove = applyBoardAction(
      hostMove.state,
      { kind: 'chess-move', from: 'e7', to: 'e5' },
      'guest',
    )
    expect('state' in guestMove).toBe(true)
    if (!('state' in guestMove) || guestMove.state.kind !== 'chess') return
    expect(guestMove.state.history.map((move) => move.san)).toEqual([
      'e4',
      'e5',
    ])
    expect(guestMove.state.turn).toBe('w')
  })

  it('plays a legal xiangqi opening move', () => {
    const state = createBoardSnapshot('xiangqi')
    if (state.kind !== 'xiangqi') throw new Error('wrong snapshot')
    const from = state.board.findIndex(
      (piece, index) =>
        piece?.color === 'r' && legalMovesFrom(state.board, index).length > 0,
    )
    expect(from).toBeGreaterThanOrEqual(0)
    const to = legalMovesFrom(state.board, from)[0]
    const outcome = applyBoardAction(
      state,
      { kind: 'xq-move', from, to },
      'host',
    )
    expect('state' in outcome).toBe(true)
    if (!('state' in outcome) || outcome.state.kind !== 'xiangqi') return
    expect(outcome.state.history).toHaveLength(1)
    expect(outcome.state.turn).toBe('b')
    expect(turnActor(outcome.state)).toBe('guest')
  })

  it('plays a legal shogi opening move', () => {
    const state = createBoardSnapshot('shogi')
    if (state.kind !== 'shogi') throw new Error('wrong snapshot')
    const from = state.position.board.findIndex(
      (piece, index) =>
        piece?.color === 'b' && movesFrom(state.position, index).length > 0,
    )
    expect(from).toBeGreaterThanOrEqual(0)
    const move = movesFrom(state.position, from)[0]
    const outcome = applyBoardAction(
      state,
      { kind: 'shogi-move', from, to: move.to, promote: move.promote },
      'host',
    )
    expect('state' in outcome).toBe(true)
    if (!('state' in outcome) || outcome.state.kind !== 'shogi') return
    expect(outcome.state.history).toHaveLength(1)
    expect(outcome.state.position.turn).toBe('w')
  })

  it('applies a chess promotion chosen by the mover', () => {
    const base = createBoardSnapshot('chess')
    if (base.kind !== 'chess') throw new Error('wrong snapshot')
    const game = new Chess('7k/P7/8/8/8/8/8/7K w - - 0 1')
    const state = { ...base, fen: game.fen() }
    const outcome = applyBoardAction(
      state,
      { kind: 'chess-move', from: 'a7', to: 'a8', promotion: 'q' },
      'host',
    )
    expect('state' in outcome).toBe(true)
    if (!('state' in outcome) || outcome.state.kind !== 'chess') return
    expect(outcome.state.history.at(-1)?.san).toBe('a8=Q+')
    expect(outcome.state.fen).toContain('Q')
  })

  it('drops a shogi piece from hand', () => {
    const base = createBoardSnapshot('shogi')
    if (base.kind !== 'shogi') throw new Error('wrong snapshot')
    const position = {
      ...base.position,
      hands: {
        ...base.position.hands,
        b: { ...base.position.hands.b, g: 1 },
      },
    }
    const to = legalDropSquares(position, 'g')[0]
    const state = { ...base, position }
    const outcome = applyBoardAction(
      state,
      { kind: 'shogi-drop', piece: 'g', to },
      'host',
    )
    expect('state' in outcome).toBe(true)
    if (!('state' in outcome) || outcome.state.kind !== 'shogi') return
    expect(outcome.state.position.board[to]).toMatchObject({
      color: 'b',
      type: 'g',
    })
    expect(outcome.state.position.hands.b.g ?? 0).toBe(0)
    expect(outcome.state.history.at(-1)?.drop).toBe('g')
  })

  it('rejects a shogi drop without the piece in hand', () => {
    const state = createBoardSnapshot('shogi')
    if (state.kind !== 'shogi') throw new Error('wrong snapshot')
    const to = legalDropSquares(state.position, 'g')[0]
    const outcome = applyBoardAction(
      state,
      { kind: 'shogi-drop', piece: 'g', to },
      'host',
    )
    expect(outcome).toEqual({ error: 'Bạn không có quân này trong tay.' })
  })

  it('plays opening moves for coup, othello, checkers, and janggi', () => {
    const othello = createBoardSnapshot('othello')
    const oRes = applyBoardAction(othello, { kind: 'othello-place', index: 3 * 8 + 2 }, 'host')
    expect('state' in oRes).toBe(true)
    if ('state' in oRes && oRes.state.kind === 'othello') {
      expect(turnActor(oRes.state)).toBe('guest')
    }

    const checkers = createBoardSnapshot('checkers')
    const cRes = applyBoardAction(checkers, { kind: 'checkers-step', from: 5 * 8 + 0, to: 4 * 8 + 1 }, 'host')
    expect('state' in cRes).toBe(true)

    const coup = createBoardSnapshot('coup')
    const cuRes = applyBoardAction(coup, { kind: 'coup-move', from: 6 * 9 + 0, to: 5 * 9 + 0 }, 'host')
    expect('state' in cuRes).toBe(true)
    if ('state' in cuRes && cuRes.state.kind === 'coup') {
      expect(cuRes.state.history[0].revealed).toBe(true)
    }

    const janggi = createBoardSnapshot('janggi')
    const jRes = applyBoardAction(janggi, { kind: 'janggi-pass' }, 'host')
    expect('state' in jRes).toBe(true)
    if ('state' in jRes) expect(turnActor(jRes.state)).toBe('guest')
  })

  it('ends every game when a player resigns', () => {
    for (const kind of [
      'caro',
      'chess',
      'xiangqi',
      'shogi',
      'coup',
      'othello',
      'checkers',
      'janggi',
    ] as const) {
      const state = createBoardSnapshot(kind)
      const outcome = applyBoardAction(state, { kind: 'resign' }, 'host')
      expect('state' in outcome).toBe(true)
      if (!('state' in outcome)) continue
      expect(boardFinished(outcome.state)).toBe(true)
      expect(boardResultText(outcome.state)?.title).toMatch(/thắng/)
    }
  })
})
