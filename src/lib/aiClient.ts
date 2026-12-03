import { Chess } from 'chess.js'
import { chooseAIMove, type AILevel, type AIMove } from './ai'
import { chooseCaroMove, type CaroLevel, type Player as CaroPlayer } from './caro'
import {
  chooseCheckersMove,
  type CheckersBoard,
  type CheckersColor,
  type CheckersLevel,
  type CheckersMove,
} from './checkers'
import { chooseChessMove, type ChessLevel } from './chessAI'
import { chooseCoUpMove, type CoUpBoard, type CoUpMove } from './coup'
import type { GameState } from './go'
import {
  chooseJanggiMove,
  type JgBoard,
  type JgColor,
  type JgLevel,
  type JgMove,
} from './janggi'
import {
  chooseOthelloMove,
  type OthelloBoard,
  type OthelloLevel,
  type OthelloPlayer,
} from './othello'
import { chooseShogiMove, type ShogiLevel, type ShogiMove, type ShogiPosition } from './shogi'
import { chooseXiangqiMove, type XqBoard, type XqColor, type XqLevel, type XqMove } from './xiangqi'
import type { AIWorkerPayload, AIWorkerResponse } from '../workers/aiWorker'
import AIWorker from '../workers/aiWorker?worker'

let workerInstance: Worker | null = null
let workerFailed = false
let nextRequestId = 1
const pending = new Map<number, (value: unknown) => void>()

function getWorker(): Worker | null {
  if (workerFailed || typeof Worker === 'undefined') return null
  if (!workerInstance) {
    try {
      workerInstance = new AIWorker()
      workerInstance.addEventListener('message', (event: MessageEvent<AIWorkerResponse>) => {
        const resolve = pending.get(event.data.id)
        if (resolve) {
          pending.delete(event.data.id)
          resolve(event.data.result)
        }
      })
      workerInstance.addEventListener('error', () => {
        workerFailed = true
        workerInstance?.terminate()
        workerInstance = null
      })
    } catch {
      workerFailed = true
      return null
    }
  }
  return workerInstance
}

async function runWithMinDelay<T>(
  work: () => Promise<T>,
  minDelayMs: number,
): Promise<T> {
  const started = performance.now()
  const result = await work()
  const elapsed = performance.now() - started
  if (elapsed < minDelayMs) {
    await new Promise((resolve) => window.setTimeout(resolve, minDelayMs - elapsed))
  }
  return result
}

function dispatchWorker<T>(
  request: AIWorkerPayload,
  fallback: () => T,
  minDelayMs = 190,
): Promise<T> {
  return runWithMinDelay(() => {
    const worker = getWorker()
    if (!worker) {
      return new Promise<T>((resolve) => {
        window.setTimeout(() => resolve(fallback()), 0)
      })
    }
    const id = nextRequestId
    nextRequestId += 1
    return new Promise<T>((resolve) => {
      pending.set(id, resolve as (value: unknown) => void)
      worker.postMessage({ ...request, id })
    })
  }, minDelayMs)
}

export function computeGoMoveAsync(
  state: GameState,
  level: AILevel,
): Promise<AIMove> {
  // Bỏ snapshots để tránh structured-clone lịch sử nặng sang Worker
  const slimState: GameState = { ...state, snapshots: [] }
  return dispatchWorker<AIMove>(
    { game: 'go', state: slimState, level },
    () => chooseAIMove(slimState, level),
  )
}

export function computeCaroMoveAsync(
  board: Uint8Array,
  aiColor: CaroPlayer,
  level: CaroLevel,
): Promise<number | null> {
  return dispatchWorker<number | null>(
    { game: 'caro', board, aiColor, level },
    () => chooseCaroMove(board, aiColor, level),
  )
}

export function computeChessMoveAsync(
  fen: string,
  level: ChessLevel,
): Promise<string | null> {
  return dispatchWorker<string | null>(
    { game: 'chess', fen, level },
    () => chooseChessMove(new Chess(fen), level),
  )
}

export function computeXiangqiMoveAsync(
  board: XqBoard,
  aiColor: XqColor,
  level: XqLevel,
): Promise<XqMove | null> {
  return dispatchWorker<XqMove | null>(
    { game: 'xiangqi', board, aiColor, level },
    () => chooseXiangqiMove(board, aiColor, level),
  )
}

export function computeShogiMoveAsync(
  position: ShogiPosition,
  level: ShogiLevel,
): Promise<ShogiMove | null> {
  return dispatchWorker<ShogiMove | null>(
    { game: 'shogi', position, level },
    () => chooseShogiMove(position, level),
  )
}

export function computeOthelloMoveAsync(
  board: OthelloBoard,
  aiColor: OthelloPlayer,
  level: OthelloLevel,
): Promise<number | null> {
  return dispatchWorker<number | null>(
    { game: 'othello', board, aiColor, level },
    () => chooseOthelloMove(board, aiColor, level),
  )
}

export function computeCheckersMoveAsync(
  board: CheckersBoard,
  aiColor: CheckersColor,
  level: CheckersLevel,
): Promise<CheckersMove | null> {
  return dispatchWorker<CheckersMove | null>(
    { game: 'checkers', board, aiColor, level },
    () => chooseCheckersMove(board, aiColor, level),
  )
}

export function computeCoUpMoveAsync(
  board: CoUpBoard,
  aiColor: XqColor,
  level: XqLevel,
): Promise<CoUpMove | null> {
  return dispatchWorker<CoUpMove | null>(
    { game: 'coup', board, aiColor, level },
    () => chooseCoUpMove(board, aiColor, level),
  )
}

export function computeJanggiMoveAsync(
  board: JgBoard,
  aiColor: JgColor,
  level: JgLevel,
): Promise<JgMove | null> {
  return dispatchWorker<JgMove | null>(
    { game: 'janggi', board, aiColor, level },
    () => chooseJanggiMove(board, aiColor, level),
  )
}
