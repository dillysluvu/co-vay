import { Chess, type PieceSymbol } from 'chess.js'
import {
  BLACK,
  WHITE,
  applyMove as applyCaroMove,
  checkWinner,
  createCaroBoard,
  isFull,
  type Player,
} from './caro'
import {
  applyMove as applyXqMove,
  createXiangqiBoard,
  describeMove as describeXqMove,
  gameResult as xqGameResult,
  legalMovesFrom as xqLegalMovesFrom,
  otherColor as otherXqColor,
  type XqBoard,
  type XqColor,
} from './xiangqi'
import {
  applyShogiMove,
  createShogiPosition,
  describeMove as describeShogiMove,
  gameResult as shogiGameResult,
  legalDropSquares,
  movesFrom as shogiMovesFrom,
  positionKey,
  type ShogiColor,
  type ShogiHandType,
  type ShogiMove,
  type ShogiPosition,
} from './shogi'

export type BoardKind = 'caro' | 'chess' | 'xiangqi' | 'shogi'
export type BoardActor = 'host' | 'guest'

export const BOARD_GAME_PREFIX: Record<BoardKind, string> = {
  caro: 'C',
  chess: 'V',
  xiangqi: 'T',
  shogi: 'S',
}

export const BOARD_GAME_LABEL: Record<BoardKind, string> = {
  caro: 'Caro',
  chess: 'Cờ vua',
  xiangqi: 'Cờ tướng',
  shogi: 'Shogi',
}

export const BOARD_GAME_INFO: Record<
  BoardKind,
  {
    label: string
    board: string
    hostSide: string
    guestSide: string
    firstSide: string
    playHref: string
    learnHref: string
    note: string
  }
> = {
  caro: {
    label: 'Caro',
    board: '15×15',
    hostSide: 'Đen',
    guestSide: 'Trắng',
    firstSide: 'Đen đi trước',
    playHref: '#/caro',
    learnHref: '#/caro/hoc',
    note: 'Nối năm quân liên tiếp',
  },
  chess: {
    label: 'Cờ vua',
    board: '8×8',
    hostSide: 'Trắng',
    guestSide: 'Đen',
    firstSide: 'Trắng đi trước',
    playHref: '#/chess',
    learnHref: '#/chess/hoc',
    note: 'Chiếu hết vua đối phương',
  },
  xiangqi: {
    label: 'Cờ tướng',
    board: '9×10',
    hostSide: 'Đỏ',
    guestSide: 'Đen',
    firstSide: 'Đỏ đi trước',
    playHref: '#/xiangqi',
    learnHref: '#/xiangqi/hoc',
    note: 'Chiếu hết tướng đối phương',
  },
  shogi: {
    label: 'Shogi',
    board: '9×9',
    hostSide: 'Đen · Tiên thủ',
    guestSide: 'Trắng · Hậu thủ',
    firstSide: 'Tiên thủ đi trước',
    playHref: '#/shogi',
    learnHref: '#/shogi/hoc',
    note: 'Chiếu hết vua, thả quân trong tay',
  },
}

export function boardKindForCode(code: string): BoardKind | null {
  const prefix = code.charAt(0).toUpperCase()
  if (prefix === 'C') return 'caro'
  if (prefix === 'V') return 'chess'
  if (prefix === 'T') return 'xiangqi'
  if (prefix === 'S') return 'shogi'
  return null
}

export interface CaroHistoryEntry {
  index: number
  player: Player
}

export interface CaroOnlineState {
  kind: 'caro'
  board: number[]
  turn: Player
  history: CaroHistoryEntry[]
  winner: Player | 0
  line: number[]
  draw: boolean
}

export interface ChessHistoryEntry {
  san: string
  from: string
  to: string
  color: 'w' | 'b'
}

export interface ChessOnlineState {
  kind: 'chess'
  fen: string
  turn: 'w' | 'b'
  history: ChessHistoryEntry[]
  lastMove: { from: string; to: string } | null
  result: { winner: 'w' | 'b' | 'draw'; reason: string } | null
}

export interface XiangqiHistoryEntry {
  from: number
  to: number
  label: string
  captured: boolean
}

export interface XiangqiOnlineState {
  kind: 'xiangqi'
  board: XqBoard
  turn: XqColor
  history: XiangqiHistoryEntry[]
  lastMove: { from: number; to: number } | null
  result: { winner: XqColor | 'draw'; reason: string } | null
}

export interface ShogiHistoryEntry {
  from: number | null
  to: number
  drop: ShogiHandType | null
  promote: boolean
  label: string
  captured: boolean
  key: string
}

export interface ShogiOnlineState {
  kind: 'shogi'
  position: ShogiPosition
  history: ShogiHistoryEntry[]
  lastMove: { from: number | null; to: number } | null
  result: { winner: ShogiColor | 'draw'; reason: string } | null
  startKey: string
}

export type BoardSnapshot =
  | CaroOnlineState
  | ChessOnlineState
  | XiangqiOnlineState
  | ShogiOnlineState

export type BoardAction =
  | { kind: 'place'; index: number }
  | {
      kind: 'chess-move'
      from: string
      to: string
      promotion?: Exclude<PieceSymbol, 'p' | 'k'>
    }
  | { kind: 'xq-move'; from: number; to: number }
  | { kind: 'shogi-move'; from: number; to: number; promote: boolean }
  | { kind: 'shogi-drop'; piece: ShogiHandType; to: number }
  | { kind: 'resign' }

export function createBoardSnapshot(kind: BoardKind): BoardSnapshot {
  if (kind === 'caro') {
    return {
      kind: 'caro',
      board: Array.from(createCaroBoard()),
      turn: BLACK,
      history: [],
      winner: 0,
      line: [],
      draw: false,
    }
  }
  if (kind === 'chess') {
    return {
      kind: 'chess',
      fen: new Chess().fen(),
      turn: 'w',
      history: [],
      lastMove: null,
      result: null,
    }
  }
  if (kind === 'xiangqi') {
    return {
      kind: 'xiangqi',
      board: createXiangqiBoard(),
      turn: 'r',
      history: [],
      lastMove: null,
      result: null,
    }
  }
  const position = createShogiPosition()
  return {
    kind: 'shogi',
    position,
    history: [],
    lastMove: null,
    result: null,
    startKey: positionKey(position),
  }
}

export function colorForActor(
  kind: BoardKind,
  actor: BoardActor,
): Player | 'w' | 'b' | 'r' | ShogiColor {
  if (kind === 'caro') return actor === 'host' ? BLACK : WHITE
  if (kind === 'chess') return actor === 'host' ? 'w' : 'b'
  if (kind === 'xiangqi') return actor === 'host' ? 'r' : 'b'
  return actor === 'host' ? 'b' : 'w'
}

export function actorForColor(
  kind: BoardKind,
  color: Player | 'w' | 'b' | 'r' | ShogiColor,
): BoardActor {
  if (kind === 'caro') return color === BLACK ? 'host' : 'guest'
  if (kind === 'chess') return color === 'w' ? 'host' : 'guest'
  if (kind === 'xiangqi') return color === 'r' ? 'host' : 'guest'
  return color === 'b' ? 'host' : 'guest'
}

export function turnActor(state: BoardSnapshot): BoardActor {
  if (state.kind === 'caro') return state.turn === BLACK ? 'host' : 'guest'
  if (state.kind === 'chess') return state.turn === 'w' ? 'host' : 'guest'
  if (state.kind === 'xiangqi') return state.turn === 'r' ? 'host' : 'guest'
  return state.position.turn === 'b' ? 'host' : 'guest'
}

export function boardFinished(state: BoardSnapshot): boolean {
  if (state.kind === 'caro') return state.winner !== 0 || state.draw
  if (state.kind === 'chess') return state.result !== null
  if (state.kind === 'xiangqi') return state.result !== null
  return state.result !== null
}

export function boardResultText(
  state: BoardSnapshot,
): { title: string; subtitle: string } | null {
  if (state.kind === 'caro') {
    if (state.winner === BLACK) {
      return { title: 'Đen thắng', subtitle: 'Năm quân liên tiếp trên một đường.' }
    }
    if (state.winner === WHITE) {
      return { title: 'Trắng thắng', subtitle: 'Năm quân liên tiếp trên một đường.' }
    }
    if (state.draw) {
      return { title: 'Hòa', subtitle: 'Bàn cờ đã kín, không còn nước thắng.' }
    }
    return null
  }
  if (state.kind === 'chess') {
    if (!state.result) return null
    if (state.result.winner === 'draw') {
      return { title: 'Hòa', subtitle: state.result.reason }
    }
    return {
      title: state.result.winner === 'w' ? 'Trắng thắng' : 'Đen thắng',
      subtitle: state.result.reason,
    }
  }
  if (state.kind === 'xiangqi') {
    if (!state.result) return null
    if (state.result.winner === 'draw') {
      return { title: 'Hòa', subtitle: state.result.reason }
    }
    return {
      title: state.result.winner === 'r' ? 'Đỏ thắng' : 'Đen thắng',
      subtitle: state.result.reason,
    }
  }
  if (!state.result) return null
  if (state.result.winner === 'draw') {
    return { title: 'Hòa', subtitle: state.result.reason }
  }
  return {
    title:
      state.result.winner === 'b'
        ? 'Đen · Tiên thủ thắng'
        : 'Trắng · Hậu thủ thắng',
    subtitle: state.result.reason,
  }
}

function chessDrawReason(game: Chess): string {
  if (game.isStalemate()) return 'Hòa — đối phương không còn nước đi hợp lệ.'
  if (game.isInsufficientMaterial()) return 'Hòa — không đủ quân để chiếu hết.'
  if (game.isThreefoldRepetition()) return 'Hòa — thế cờ lặp lại ba lần.'
  if (game.isDrawByFiftyMoves()) return 'Hòa — luật 50 nước không ăn quân.'
  return 'Hòa.'
}

function resignState(state: BoardSnapshot, actor: BoardActor): BoardSnapshot {
  const winner = colorForActor(state.kind, actor === 'host' ? 'guest' : 'host')
  if (state.kind === 'caro') {
    return {
      ...state,
      winner: winner as Player,
      line: [],
      draw: false,
    }
  }
  if (state.kind === 'chess') {
    return {
      ...state,
      result: { winner: winner as 'w' | 'b', reason: 'Đối phương đã đầu hàng.' },
    }
  }
  if (state.kind === 'xiangqi') {
    return {
      ...state,
      result: { winner: winner as XqColor, reason: 'Đối phương đã đầu hàng.' },
    }
  }
  return {
    ...state,
    result: {
      winner: winner as ShogiColor,
      reason: 'Đối phương đã đầu hàng.',
    },
  }
}

export function applyBoardAction(
  state: BoardSnapshot,
  action: BoardAction,
  actor: BoardActor,
): { state: BoardSnapshot } | { error: string } {
  if (boardFinished(state)) return { error: 'Ván đấu đã kết thúc.' }
  if (action.kind === 'resign') return { state: resignState(state, actor) }
  if (turnActor(state) !== actor) return { error: 'Chưa đến lượt của bạn.' }

  if (state.kind === 'caro') {
    if (action.kind !== 'place') return { error: 'Nước đi không hợp lệ.' }
    if (
      !Number.isInteger(action.index) ||
      action.index < 0 ||
      action.index >= state.board.length
    ) {
      return { error: 'Ô cờ không hợp lệ.' }
    }
    if (state.board[action.index] !== 0) return { error: 'Ô này đã có quân.' }
    const board = Uint8Array.from(state.board)
    const nextBoard = applyCaroMove(board, action.index, state.turn)
    const win = checkWinner(nextBoard, action.index)
    const draw = win === null && isFull(nextBoard)
    return {
      state: {
        ...state,
        board: Array.from(nextBoard),
        turn: state.turn === BLACK ? WHITE : BLACK,
        history: [...state.history, { index: action.index, player: state.turn }],
        winner: win?.winner ?? 0,
        line: win?.line ?? [],
        draw,
      },
    }
  }

  if (state.kind === 'chess') {
    if (action.kind !== 'chess-move') return { error: 'Nước đi không hợp lệ.' }
    const game = new Chess(state.fen)
    if (game.turn() !== colorForActor('chess', actor)) {
      return { error: 'Chưa đến lượt của bạn.' }
    }
    const piece = game.get(action.from as never)
    if (!piece) return { error: 'Không có quân ở ô xuất phát.' }
    try {
      game.move({
        from: action.from,
        to: action.to,
        promotion: action.promotion ?? 'q',
      })
    } catch {
      return { error: 'Nước đi không hợp lệ.' }
    }
    const verbose = game.history({ verbose: true })
    const last = verbose[verbose.length - 1]
    const history = last
      ? [
          ...state.history,
          {
            san: last.san,
            from: last.from,
            to: last.to,
            color: last.color,
          },
        ]
      : state.history
    let result: ChessOnlineState['result'] = null
    if (game.isCheckmate()) {
      result = {
        winner: game.turn() === 'w' ? 'b' : 'w',
        reason: 'Chiếu hết vua đối phương.',
      }
    } else if (game.isDraw()) {
      result = { winner: 'draw', reason: chessDrawReason(game) }
    }
    return {
      state: {
        ...state,
        fen: game.fen(),
        turn: game.turn(),
        history,
        lastMove: last ? { from: last.from, to: last.to } : state.lastMove,
        result,
      },
    }
  }

  if (state.kind === 'xiangqi') {
    if (action.kind !== 'xq-move') return { error: 'Nước đi không hợp lệ.' }
    if (state.turn !== colorForActor('xiangqi', actor)) {
      return { error: 'Chưa đến lượt của bạn.' }
    }
    if (!xqLegalMovesFrom(state.board, action.from).includes(action.to)) {
      return { error: 'Nước đi không hợp lệ.' }
    }
    const label = describeXqMove(state.board, action.from, action.to)
    const next = applyXqMove(state.board, action.from, action.to)
    const turn = otherXqColor(state.turn)
    const outcome = xqGameResult(next.board, turn)
    return {
      state: {
        ...state,
        board: next.board,
        turn,
        history: [
          ...state.history,
          {
            from: action.from,
            to: action.to,
            label,
            captured: Boolean(next.captured),
          },
        ],
        lastMove: { from: action.from, to: action.to },
        result: outcome.over
          ? {
              winner: outcome.winner ?? turn,
              reason:
                outcome.reason === 'checkmate'
                  ? 'Chiếu hết tướng đối phương.'
                  : 'Đối phương không còn nước đi hợp lệ.',
            }
          : null,
      },
    }
  }

  if (state.kind === 'shogi') {
    if (state.position.turn !== colorForActor('shogi', actor)) {
      return { error: 'Chưa đến lượt của bạn.' }
    }
    let move: ShogiMove | undefined
    if (action.kind === 'shogi-move') {
      const options = shogiMovesFrom(state.position, action.from).filter(
        (item) => item.drop === null && item.to === action.to,
      )
      move =
        options.find((item) => item.promote === action.promote) ??
        (options.length === 1 ? options[0] : undefined)
    } else if (action.kind === 'shogi-drop') {
      if ((state.position.hands[state.position.turn][action.piece] ?? 0) <= 0) {
        return { error: 'Bạn không có quân này trong tay.' }
      }
      if (!legalDropSquares(state.position, action.piece).includes(action.to)) {
        return { error: 'Không thể thả quân ở ô này.' }
      }
      move = {
        from: null,
        to: action.to,
        drop: action.piece,
        promote: false,
      }
    } else {
      return { error: 'Nước đi không hợp lệ.' }
    }
    if (!move) return { error: 'Nước đi không hợp lệ.' }

    const label = describeShogiMove(state.position, move)
    const captured = Boolean(state.position.board[move.to])
    const next = applyShogiMove(state.position, move)
    const key = positionKey(next)
    const occurrences =
      (key === state.startKey ? 1 : 0) +
      state.history.filter((item) => item.key === key).length
    const history: ShogiHistoryEntry[] = [
      ...state.history,
      {
        from: move.from,
        to: move.to,
        drop: move.drop,
        promote: move.promote,
        label,
        captured,
        key,
      },
    ]
    const outcome = shogiGameResult(next)
    return {
      state: {
        ...state,
        position: next,
        history,
        lastMove: { from: move.from, to: move.to },
        result:
          occurrences >= 4
            ? { winner: 'draw', reason: 'Hòa — thế cờ lặp lại bốn lần (sennichite).' }
            : outcome.over
              ? {
                  winner: outcome.winner ?? next.turn,
                  reason:
                    outcome.reason === 'checkmate'
                      ? 'Chiếu hết vua đối phương.'
                      : 'Đối phương không còn nước đi hợp lệ.',
                }
              : null,
      },
    }
  }

  return { error: 'Nước đi không hợp lệ.' }
}
