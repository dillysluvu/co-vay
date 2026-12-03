import { Chess, type PieceSymbol, type Square } from 'chess.js'
import { chooseAIMove, type AILevel, type AIMove } from '../lib/ai'
import { chooseCaroMove, type CaroLevel, type Player as CaroPlayer } from '../lib/caro'
import {
  allLegalMoves as allCheckersMoves,
  chooseCheckersMove,
  type CheckersBoard,
  type CheckersColor,
  type CheckersLevel,
  type CheckersMove,
} from '../lib/checkers'
import { chooseChessMove, type ChessLevel } from '../lib/chessAI'
import { chooseCoUpMove, type CoUpBoard, type CoUpMove } from '../lib/coup'
import type { GameState } from '../lib/go'
import {
  chooseJanggiMove,
  legalJanggiMovesFrom,
  type JgBoard,
  type JgColor,
  type JgLevel,
  type JgMove,
  type JgPieceType,
} from '../lib/janggi'
import {
  chooseOthelloMove,
  flippedIndices,
  type OthelloBoard,
  type OthelloLevel,
  type OthelloPlayer,
} from '../lib/othello'
import { chooseShogiMove, type ShogiLevel, type ShogiMove, type ShogiPosition } from '../lib/shogi'
import {
  chooseXiangqiMove,
  legalMovesFrom,
  type XqBoard,
  type XqColor,
  type XqLevel,
  type XqMove,
  type XqPieceType,
} from '../lib/xiangqi'

export type AIWorkerPayload =
  | { game: 'go'; state: GameState; level: AILevel }
  | { game: 'caro'; board: Uint8Array; aiColor: CaroPlayer; level: CaroLevel }
  | { game: 'chess'; fen: string; level: ChessLevel }
  | { game: 'xiangqi'; board: XqBoard; aiColor: XqColor; level: XqLevel }
  | { game: 'shogi'; position: ShogiPosition; level: ShogiLevel }
  | { game: 'othello'; board: OthelloBoard; aiColor: OthelloPlayer; level: OthelloLevel }
  | { game: 'checkers'; board: CheckersBoard; aiColor: CheckersColor; level: CheckersLevel }
  | { game: 'coup'; board: CoUpBoard; aiColor: XqColor; level: XqLevel }
  | { game: 'janggi'; board: JgBoard; aiColor: JgColor; level: JgLevel }

export type AIWorkerRequest = AIWorkerPayload & { id: number }

export type AIWorkerResult =
  | AIMove
  | number
  | string
  | XqMove
  | ShogiMove
  | CheckersMove
  | CoUpMove
  | JgMove
  | null

export interface AIWorkerResponse {
  id: number
  result: AIWorkerResult
}

interface KydaoWasmExports {
  memory: WebAssembly.Memory
  io_ptr: () => number
  caro_best_move: (player: number, level: number, seed: number) => number
  xiangqi_best_move: (side: number, level: number, seed: number) => number
  chess_best_move: (
    side: number,
    castling: number,
    epSq: number,
    level: number,
    seed: number,
  ) => number
  othello_best_move: (side: number, level: number, seed: number) => number
  checkers_best_move: (side: number, level: number, seed: number) => number
  janggi_best_move: (side: number, level: number, seed: number) => number
}

let wasmPromise: Promise<KydaoWasmExports | null> | null = null

function loadWasm(): Promise<KydaoWasmExports | null> {
  if (wasmPromise) return wasmPromise
  wasmPromise = (async () => {
    try {
      const url = new URL('/kydao-engine.wasm', globalThis.location.origin)
      const response = await fetch(url)
      if (!response.ok) return null
      const bytes = await response.arrayBuffer()
      const { instance } = await WebAssembly.instantiate(bytes)
      return instance.exports as unknown as KydaoWasmExports
    } catch {
      return null
    }
  })()
  return wasmPromise
}

function levelCode(
  level: 'beginner' | 'casual' | 'intermediate' | 'easy' | 'medium' | 'hard',
): number {
  if (level === 'beginner' || level === 'easy') return 0
  if (level === 'intermediate' || level === 'hard') return 2
  return 1
}

function randomSeed(): number {
  return ((Math.random() * 0xffff_fffe) >>> 0) + 1
}

const XQ_CODE: Record<XqPieceType, number> = {
  k: 1,
  a: 2,
  e: 3,
  h: 4,
  r: 5,
  c: 6,
  p: 7,
}

const JG_CODE: Record<JgPieceType, number> = {
  k: 1,
  a: 2,
  e: 3,
  h: 4,
  r: 5,
  c: 6,
  p: 7,
}

const CHESS_CODE: Record<PieceSymbol, number> = {
  p: 1,
  n: 2,
  b: 3,
  r: 4,
  q: 5,
  k: 6,
}

const CHESS_PROMO: Record<number, PieceSymbol> = {
  2: 'n',
  3: 'b',
  4: 'r',
  5: 'q',
}

const CHESS_FILES = 'abcdefgh'

function sqToAlgebraic(sq: number): Square {
  const col = sq % 8
  const row = Math.floor(sq / 8)
  return `${CHESS_FILES[col]}${8 - row}` as Square
}

function runWasmCaro(
  wasm: KydaoWasmExports,
  board: Uint8Array,
  aiColor: CaroPlayer,
  level: CaroLevel,
): number | null {
  const mem = new Uint8Array(wasm.memory.buffer, wasm.io_ptr(), 225)
  mem.set(board.subarray(0, 225))
  const index = wasm.caro_best_move(aiColor, levelCode(level), randomSeed())
  if (index >= 0 && index < 225 && board[index] === 0) return index
  return null
}

function runWasmXiangqi(
  wasm: KydaoWasmExports,
  board: XqBoard,
  aiColor: XqColor,
  level: XqLevel,
): XqMove | null {
  const mem = new Int8Array(wasm.memory.buffer, wasm.io_ptr(), 90)
  for (let i = 0; i < 90; i += 1) {
    const piece = board[i]
    if (!piece) mem[i] = 0
    else mem[i] = piece.color === 'r' ? XQ_CODE[piece.type] : -XQ_CODE[piece.type]
  }
  const encoded = wasm.xiangqi_best_move(
    aiColor === 'r' ? 1 : -1,
    levelCode(level),
    randomSeed(),
  )
  if (encoded < 0) return null
  const from = (encoded >> 8) & 0xff
  const to = encoded & 0xff
  const piece = from < 90 ? board[from] : null
  if (
    piece &&
    piece.color === aiColor &&
    to < 90 &&
    legalMovesFrom(board, from).includes(to)
  ) {
    return { from, to, piece, captured: board[to] ?? null }
  }
  return null
}

function runWasmChess(
  wasm: KydaoWasmExports,
  fen: string,
  level: ChessLevel,
): string | null {
  const game = new Chess(fen)
  const board = game.board()
  const mem = new Int8Array(wasm.memory.buffer, wasm.io_ptr(), 64)
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const piece = board[r][c]
      const i = r * 8 + c
      if (!piece) mem[i] = 0
      else mem[i] = piece.color === 'w' ? CHESS_CODE[piece.type] : -CHESS_CODE[piece.type]
    }
  }

  const parts = fen.split(' ')
  const side = parts[1] === 'b' ? -1 : 1
  const castleStr = parts[2] ?? '-'
  let castling = 0
  if (castleStr.includes('K')) castling |= 1
  if (castleStr.includes('Q')) castling |= 2
  if (castleStr.includes('k')) castling |= 4
  if (castleStr.includes('q')) castling |= 8

  const epStr = parts[3] ?? '-'
  let epSq = -1
  if (epStr.length === 2) {
    const file = CHESS_FILES.indexOf(epStr[0])
    const rank = Number(epStr[1])
    if (file >= 0 && rank >= 1 && rank <= 8) {
      epSq = (8 - rank) * 8 + file
    }
  }

  const encoded = wasm.chess_best_move(
    side,
    castling,
    epSq,
    levelCode(level),
    randomSeed(),
  )
  if (encoded < 0) return null

  const from = sqToAlgebraic(encoded & 63)
  const to = sqToAlgebraic((encoded >> 6) & 63)
  const promoCode = (encoded >> 12) & 7
  const promotion = CHESS_PROMO[promoCode]

  try {
    const move = game.move(promotion ? { from, to, promotion } : { from, to })
    return move.san
  } catch {
    return null
  }
}

function runWasmOthello(
  wasm: KydaoWasmExports,
  board: OthelloBoard,
  aiColor: OthelloPlayer,
  level: OthelloLevel,
): number | null {
  if (typeof wasm.othello_best_move !== 'function') return null
  const mem = new Int8Array(wasm.memory.buffer, wasm.io_ptr(), 64)
  mem.set(board.subarray(0, 64))
  const idx = wasm.othello_best_move(aiColor, levelCode(level), randomSeed())
  if (idx >= 0 && idx < 64 && flippedIndices(board, idx, aiColor).length > 0) {
    return idx
  }
  return null
}

function runWasmCheckers(
  wasm: KydaoWasmExports,
  board: CheckersBoard,
  aiColor: CheckersColor,
  level: CheckersLevel,
): CheckersMove | null {
  if (typeof wasm.checkers_best_move !== 'function') return null
  const mem = new Int8Array(wasm.memory.buffer, wasm.io_ptr(), 64)
  for (let i = 0; i < 64; i += 1) {
    const p = board[i]
    if (!p) mem[i] = 0
    else {
      const mag = p.king ? 2 : 1
      mem[i] = p.color === 'r' ? mag : -mag
    }
  }
  const pathLen = wasm.checkers_best_move(
    aiColor === 'r' ? 1 : -1,
    levelCode(level),
    randomSeed(),
  )
  if (pathLen < 2 || pathLen > 12) return null
  const outBuf = new Uint8Array(wasm.memory.buffer, wasm.io_ptr() + 64, pathLen)
  const path = Array.from(outBuf)
  const legal = allCheckersMoves(board, aiColor)
  const exact = legal.find(
    (mv) =>
      mv.path.length === path.length &&
      mv.path.every((sq, idx) => sq === path[idx]),
  )
  return exact ?? null
}

function runWasmJanggi(
  wasm: KydaoWasmExports,
  board: JgBoard,
  aiColor: JgColor,
  level: JgLevel,
): JgMove | null {
  if (typeof wasm.janggi_best_move !== 'function') return null
  const mem = new Int8Array(wasm.memory.buffer, wasm.io_ptr(), 90)
  for (let i = 0; i < 90; i += 1) {
    const piece = board[i]
    if (!piece) mem[i] = 0
    else mem[i] = piece.color === 'c' ? JG_CODE[piece.type] : -JG_CODE[piece.type]
  }
  const encoded = wasm.janggi_best_move(
    aiColor === 'c' ? 1 : -1,
    levelCode(level),
    randomSeed(),
  )
  if (encoded < 0) return null
  const from = (encoded >> 8) & 0xff
  const to = encoded & 0xff
  const piece = from < 90 ? board[from] : null
  if (
    piece &&
    piece.color === aiColor &&
    to < 90 &&
    legalJanggiMovesFrom(board, from).includes(to)
  ) {
    return { from, to, piece, captured: board[to] ?? null }
  }
  return null
}

globalThis.addEventListener('message', async (event: MessageEvent<AIWorkerRequest>) => {
  const req = event.data
  let result: AIWorkerResult = null

  if (req.game === 'go') {
    result = chooseAIMove(req.state, req.level)
  } else if (req.game === 'caro') {
    const wasm = await loadWasm()
    result =
      (wasm ? runWasmCaro(wasm, req.board, req.aiColor, req.level) : null) ??
      chooseCaroMove(req.board, req.aiColor, req.level)
  } else if (req.game === 'chess') {
    const wasm = await loadWasm()
    result =
      (wasm ? runWasmChess(wasm, req.fen, req.level) : null) ??
      chooseChessMove(new Chess(req.fen), req.level)
  } else if (req.game === 'xiangqi') {
    const wasm = await loadWasm()
    result =
      (wasm ? runWasmXiangqi(wasm, req.board, req.aiColor, req.level) : null) ??
      chooseXiangqiMove(req.board, req.aiColor, req.level)
  } else if (req.game === 'shogi') {
    result = chooseShogiMove(req.position, req.level)
  } else if (req.game === 'othello') {
    const wasm = await loadWasm()
    result =
      (wasm ? runWasmOthello(wasm, req.board, req.aiColor, req.level) : null) ??
      chooseOthelloMove(req.board, req.aiColor, req.level)
  } else if (req.game === 'checkers') {
    const wasm = await loadWasm()
    result =
      (wasm ? runWasmCheckers(wasm, req.board, req.aiColor, req.level) : null) ??
      chooseCheckersMove(req.board, req.aiColor, req.level)
  } else if (req.game === 'coup') {
    result = chooseCoUpMove(req.board, req.aiColor, req.level)
  } else if (req.game === 'janggi') {
    const wasm = await loadWasm()
    result =
      (wasm ? runWasmJanggi(wasm, req.board, req.aiColor, req.level) : null) ??
      chooseJanggiMove(req.board, req.aiColor, req.level)
  }

  const response: AIWorkerResponse = { id: req.id, result }
  globalThis.postMessage(response)
})
