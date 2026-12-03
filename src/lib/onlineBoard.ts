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
  applyInteractiveStep as applyCheckersStep,
  checkersWinner,
  createCheckersBoard,
  interactiveTargetsFrom as checkersTargetsFrom,
  otherColor as otherCheckersColor,
  squareLabel as checkersSquareLabel,
  type CheckersBoard,
  type CheckersColor,
} from './checkers'
import {
  applyCoUpMove,
  coUpGameResult,
  createCoUpBoard,
  describeCoUpMove,
  legalCoUpMovesFrom,
  otherColor as otherCoUpColor,
  type CoUpBoard,
} from './coup'
import {
  applyJanggiMove,
  createJanggiBoard,
  describeJanggiMove,
  isJanggiInCheck,
  janggiGameResult,
  legalJanggiMovesFrom,
  otherColor as otherJanggiColor,
  type JgBoard,
  type JgColor,
} from './janggi'
import {
  OTHELLO_BLACK,
  OTHELLO_WHITE,
  applyOthelloMove,
  countDiscs,
  createOthelloBoard,
  isOthelloOver,
  legalMoves as othelloLegalMoves,
  otherPlayer as otherOthelloPlayer,
  othelloWinner,
  pointLabel as othelloPointLabel,
  type OthelloPlayer,
} from './othello'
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

export type BoardKind =
  | 'caro'
  | 'chess'
  | 'xiangqi'
  | 'shogi'
  | 'coup'
  | 'othello'
  | 'checkers'
  | 'janggi'
export type BoardActor = 'host' | 'guest'

export const BOARD_GAME_PREFIX: Record<BoardKind, string> = {
  caro: 'C',
  chess: 'V',
  xiangqi: 'T',
  shogi: 'S',
  coup: 'U',
  othello: 'O',
  checkers: 'D',
  janggi: 'J',
}

export const BOARD_GAME_LABEL: Record<BoardKind, string> = {
  caro: 'Caro',
  chess: 'Cờ vua',
  xiangqi: 'Cờ tướng',
  shogi: 'Shogi',
  coup: 'Cờ Úp',
  othello: 'Othello',
  checkers: 'Cờ Đam',
  janggi: 'Janggi',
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
    note: 'Chiếu hết vua · hỗ trợ premove',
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
  coup: {
    label: 'Cờ Úp',
    board: '9×10',
    hostSide: 'Đỏ',
    guestSide: 'Đen',
    firstSide: 'Đỏ đi trước',
    playHref: '#/coup',
    learnHref: '#/coup/hoc',
    note: '30 quân úp tráo ngẫu nhiên, Sĩ Tượng qua sông',
  },
  othello: {
    label: 'Othello',
    board: '8×8',
    hostSide: 'Đen',
    guestSide: 'Trắng',
    firstSide: 'Đen đi trước',
    playHref: '#/othello',
    learnHref: '#/othello/hoc',
    note: 'Kẹp lật quân 8 hướng, tranh 4 góc',
  },
  checkers: {
    label: 'Cờ Đam',
    board: '8×8',
    hostSide: 'Đỏ',
    guestSide: 'Trắng',
    firstSide: 'Đỏ đi trước',
    playHref: '#/checkers',
    learnHref: '#/checkers/hoc',
    note: 'Ăn bắt buộc, nhảy liên hoàn & phong Vua',
  },
  janggi: {
    label: 'Janggi',
    board: '9×10',
    hostSide: 'Cho (Xanh)',
    guestSide: 'Han (Đỏ)',
    firstSide: 'Cho đi trước',
    playHref: '#/janggi',
    learnHref: '#/janggi/hoc',
    note: 'Cờ Triều Tiên, chéo cung & Pháo cần ngòi',
  },
}

export function boardKindForCode(code: string): BoardKind | null {
  const prefix = code.charAt(0).toUpperCase()
  if (prefix === 'C') return 'caro'
  if (prefix === 'V') return 'chess'
  if (prefix === 'T') return 'xiangqi'
  if (prefix === 'S') return 'shogi'
  if (prefix === 'U') return 'coup'
  if (prefix === 'O') return 'othello'
  if (prefix === 'D') return 'checkers'
  if (prefix === 'J') return 'janggi'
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

export interface CoUpHistoryEntry {
  from: number
  to: number
  label: string
  captured: boolean
  revealed: boolean
}

export interface CoUpOnlineState {
  kind: 'coup'
  board: CoUpBoard
  turn: XqColor
  history: CoUpHistoryEntry[]
  lastMove: { from: number; to: number; revealed?: boolean } | null
  result: { winner: XqColor | 'draw'; reason: string } | null
}

export interface OthelloHistoryEntry {
  index: number
  player: OthelloPlayer
  flipped: number
  label: string
  captured: boolean
}

export interface OthelloOnlineState {
  kind: 'othello'
  board: number[]
  turn: OthelloPlayer
  history: OthelloHistoryEntry[]
  lastMove: number | null
  lastFlipped: number[]
  result: { winner: OthelloPlayer | 'draw'; reason: string } | null
}

export interface CheckersHistoryEntry {
  from: number
  to: number
  label: string
  captured: boolean
}

export interface CheckersOnlineState {
  kind: 'checkers'
  board: CheckersBoard
  turn: CheckersColor
  lockedPiece: number | null
  history: CheckersHistoryEntry[]
  lastMove: { from: number; to: number } | null
  result: { winner: CheckersColor | 'draw'; reason: string } | null
}

export interface JanggiHistoryEntry {
  from: number | null
  to: number | null
  label: string
  captured: boolean
}

export interface JanggiOnlineState {
  kind: 'janggi'
  board: JgBoard
  turn: JgColor
  history: JanggiHistoryEntry[]
  lastMove: { from: number | null; to: number | null } | null
  result: { winner: JgColor | 'draw'; reason: string } | null
}

export type BoardSnapshot =
  | CaroOnlineState
  | ChessOnlineState
  | XiangqiOnlineState
  | ShogiOnlineState
  | CoUpOnlineState
  | OthelloOnlineState
  | CheckersOnlineState
  | JanggiOnlineState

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
  | { kind: 'coup-move'; from: number; to: number }
  | { kind: 'othello-place'; index: number }
  | { kind: 'checkers-step'; from: number; to: number }
  | { kind: 'janggi-move'; from: number; to: number }
  | { kind: 'janggi-pass' }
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
  if (kind === 'coup') {
    return {
      kind: 'coup',
      board: createCoUpBoard(),
      turn: 'r',
      history: [],
      lastMove: null,
      result: null,
    }
  }
  if (kind === 'othello') {
    return {
      kind: 'othello',
      board: Array.from(createOthelloBoard()),
      turn: OTHELLO_BLACK,
      history: [],
      lastMove: null,
      lastFlipped: [],
      result: null,
    }
  }
  if (kind === 'checkers') {
    return {
      kind: 'checkers',
      board: createCheckersBoard(),
      turn: 'r',
      lockedPiece: null,
      history: [],
      lastMove: null,
      result: null,
    }
  }
  if (kind === 'janggi') {
    return {
      kind: 'janggi',
      board: createJanggiBoard(),
      turn: 'c',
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

export type AnyBoardColor =
  | Player
  | 'w'
  | 'b'
  | 'r'
  | ShogiColor
  | OthelloPlayer
  | CheckersColor
  | JgColor

export function colorForActor(kind: BoardKind, actor: BoardActor): AnyBoardColor {
  if (kind === 'caro') return actor === 'host' ? BLACK : WHITE
  if (kind === 'chess') return actor === 'host' ? 'w' : 'b'
  if (kind === 'xiangqi' || kind === 'coup') return actor === 'host' ? 'r' : 'b'
  if (kind === 'othello') return actor === 'host' ? OTHELLO_BLACK : OTHELLO_WHITE
  if (kind === 'checkers') return actor === 'host' ? 'r' : 'w'
  if (kind === 'janggi') return actor === 'host' ? 'c' : 'h'
  return actor === 'host' ? 'b' : 'w'
}

export function actorForColor(kind: BoardKind, color: AnyBoardColor): BoardActor {
  if (kind === 'caro') return color === BLACK ? 'host' : 'guest'
  if (kind === 'chess') return color === 'w' ? 'host' : 'guest'
  if (kind === 'xiangqi' || kind === 'coup') return color === 'r' ? 'host' : 'guest'
  if (kind === 'othello') return color === OTHELLO_BLACK ? 'host' : 'guest'
  if (kind === 'checkers') return color === 'r' ? 'host' : 'guest'
  if (kind === 'janggi') return color === 'c' ? 'host' : 'guest'
  return color === 'b' ? 'host' : 'guest'
}

export function turnActor(state: BoardSnapshot): BoardActor {
  if (state.kind === 'caro') return state.turn === BLACK ? 'host' : 'guest'
  if (state.kind === 'chess') return state.turn === 'w' ? 'host' : 'guest'
  if (state.kind === 'xiangqi' || state.kind === 'coup') {
    return state.turn === 'r' ? 'host' : 'guest'
  }
  if (state.kind === 'othello') {
    return state.turn === OTHELLO_BLACK ? 'host' : 'guest'
  }
  if (state.kind === 'checkers') return state.turn === 'r' ? 'host' : 'guest'
  if (state.kind === 'janggi') return state.turn === 'c' ? 'host' : 'guest'
  return state.position.turn === 'b' ? 'host' : 'guest'
}

export function boardFinished(state: BoardSnapshot): boolean {
  if (state.kind === 'caro') return state.winner !== 0 || state.draw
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
  if (!state.result) return null
  if (state.result.winner === 'draw') {
    return { title: 'Hòa', subtitle: state.result.reason }
  }
  if (state.kind === 'chess') {
    return {
      title: state.result.winner === 'w' ? 'Trắng thắng' : 'Đen thắng',
      subtitle: state.result.reason,
    }
  }
  if (state.kind === 'xiangqi' || state.kind === 'coup') {
    return {
      title: state.result.winner === 'r' ? 'Đỏ thắng' : 'Đen thắng',
      subtitle: state.result.reason,
    }
  }
  if (state.kind === 'othello') {
    return {
      title: state.result.winner === OTHELLO_BLACK ? 'Đen thắng' : 'Trắng thắng',
      subtitle: state.result.reason,
    }
  }
  if (state.kind === 'checkers') {
    return {
      title: state.result.winner === 'r' ? 'Đỏ thắng' : 'Trắng thắng',
      subtitle: state.result.reason,
    }
  }
  if (state.kind === 'janggi') {
    return {
      title: state.result.winner === 'c' ? 'Cho (Xanh) thắng' : 'Han (Đỏ) thắng',
      subtitle: state.result.reason,
    }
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
  return {
    ...state,
    result: {
      winner: winner as never,
      reason: 'Đối phương đã đầu hàng.',
    },
  } as BoardSnapshot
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

  if (state.kind === 'coup') {
    if (action.kind !== 'coup-move') return { error: 'Nước đi không hợp lệ.' }
    if (!legalCoUpMovesFrom(state.board, action.from).includes(action.to)) {
      return { error: 'Nước đi không hợp lệ.' }
    }
    const { board: nextBoard, move } = applyCoUpMove(
      state.board,
      action.from,
      action.to,
    )
    const turn = otherCoUpColor(state.turn)
    const outcome = coUpGameResult(nextBoard, turn)
    return {
      state: {
        ...state,
        board: nextBoard,
        turn,
        history: [
          ...state.history,
          {
            from: action.from,
            to: action.to,
            label: describeCoUpMove(move),
            captured: Boolean(move.captured),
            revealed: move.revealed,
          },
        ],
        lastMove: { from: action.from, to: action.to, revealed: move.revealed },
        result: outcome
          ? {
              winner: outcome.winner,
              reason:
                outcome.reason === 'checkmate'
                  ? 'Chiếu bí tướng đối phương.'
                  : 'Đối phương không còn nước đi hợp lệ.',
            }
          : null,
      },
    }
  }

  if (state.kind === 'othello') {
    if (action.kind !== 'othello-place') return { error: 'Nước đi không hợp lệ.' }
    const board = Int8Array.from(state.board)
    const applied = applyOthelloMove(board, action.index, state.turn)
    if (!applied) return { error: 'Ô này không lật được quân đối phương.' }

    const nextCandidate = otherOthelloPlayer(state.turn)
    const oppMoves = othelloLegalMoves(applied.board, nextCandidate)
    const myMoves = othelloLegalMoves(applied.board, state.turn)
    const nextTurn =
      oppMoves.length === 0 && myMoves.length > 0 ? state.turn : nextCandidate

    const over = isOthelloOver(applied.board)
    const win = over ? othelloWinner(applied.board) : null
    const counts = countDiscs(applied.board)

    return {
      state: {
        ...state,
        board: Array.from(applied.board),
        turn: nextTurn,
        lastMove: action.index,
        lastFlipped: applied.flipped,
        history: [
          ...state.history,
          {
            index: action.index,
            player: state.turn,
            flipped: applied.flipped.length,
            label: `${state.turn === OTHELLO_BLACK ? 'Đen' : 'Trắng'} ${othelloPointLabel(action.index)} (+${applied.flipped.length})`,
            captured: applied.flipped.length >= 3,
          },
        ],
        result:
          over && win
            ? {
                winner: win,
                reason: `Tỷ số chung cuộc: Đen ${counts.black} – Trắng ${counts.white}.`,
              }
            : null,
      },
    }
  }

  if (state.kind === 'checkers') {
    if (action.kind !== 'checkers-step') return { error: 'Nước đi không hợp lệ.' }
    const legal = checkersTargetsFrom(
      state.board,
      state.turn,
      action.from,
      state.lockedPiece,
    )
    const hit = legal.find((t) => t.to === action.to)
    if (!hit) return { error: 'Nước đi không hợp lệ.' }

    const res = applyCheckersStep(
      state.board,
      action.from,
      action.to,
      hit.captured,
    )
    const nextTurn = res.mustContinue ? state.turn : otherCheckersColor(state.turn)
    const nextLocked = res.mustContinue ? action.to : null
    const win = res.mustContinue ? null : checkersWinner(res.board, nextTurn)
    const sep = hit.captured !== null ? '×' : '→'
    const label = `${state.turn === 'r' ? 'Đỏ' : 'Trắng'} ${checkersSquareLabel(action.from)}${sep}${checkersSquareLabel(action.to)}${res.crowned ? ' (Vua)' : ''}`

    return {
      state: {
        ...state,
        board: res.board,
        turn: nextTurn,
        lockedPiece: nextLocked,
        lastMove: { from: action.from, to: action.to },
        history: [
          ...state.history,
          {
            from: action.from,
            to: action.to,
            label,
            captured: hit.captured !== null,
          },
        ],
        result: win
          ? {
              winner: win,
              reason: 'Đối phương đã hết quân hoặc hết nước đi hợp lệ.',
            }
          : null,
      },
    }
  }

  if (state.kind === 'janggi') {
    if (action.kind === 'janggi-pass') {
      if (isJanggiInCheck(state.board, state.turn)) {
        return { error: 'Đang bị chiếu tướng — không thể bỏ lượt.' }
      }
      const turn = otherJanggiColor(state.turn)
      return {
        state: {
          ...state,
          turn,
          lastMove: null,
          history: [
            ...state.history,
            { from: null, to: null, label: 'Bỏ lượt (Han-su)', captured: false },
          ],
        },
      }
    }
    if (action.kind !== 'janggi-move') return { error: 'Nước đi không hợp lệ.' }
    if (!legalJanggiMovesFrom(state.board, action.from).includes(action.to)) {
      return { error: 'Nước đi không hợp lệ.' }
    }
    const piece = state.board[action.from]
    const captured = state.board[action.to]
    const nextBoard = applyJanggiMove(state.board, action.from, action.to)
    const turn = otherJanggiColor(state.turn)
    const outcome = janggiGameResult(nextBoard, turn)
    return {
      state: {
        ...state,
        board: nextBoard,
        turn,
        lastMove: { from: action.from, to: action.to },
        history: [
          ...state.history,
          {
            from: action.from,
            to: action.to,
            label: describeJanggiMove({
              from: action.from,
              to: action.to,
              piece,
              captured,
            }),
            captured: Boolean(captured),
          },
        ],
        result: outcome
          ? {
              winner: outcome.winner,
              reason:
                outcome.reason === 'checkmate'
                  ? 'Chiếu bí tướng đối phương.'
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
