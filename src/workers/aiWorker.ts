import { Chess } from 'chess.js'
import { chooseAIMove, type AILevel, type AIMove } from '../lib/ai'
import { chooseCaroMove, type CaroLevel, type Player as CaroPlayer } from '../lib/caro'
import { chooseChessMove, type ChessLevel } from '../lib/chessAI'
import type { GameState } from '../lib/go'
import { chooseShogiMove, type ShogiLevel, type ShogiMove, type ShogiPosition } from '../lib/shogi'
import { chooseXiangqiMove, type XqBoard, type XqColor, type XqLevel, type XqMove } from '../lib/xiangqi'

export type AIWorkerPayload =
  | { game: 'go'; state: GameState; level: AILevel }
  | { game: 'caro'; board: Uint8Array; aiColor: CaroPlayer; level: CaroLevel }
  | { game: 'chess'; fen: string; level: ChessLevel }
  | { game: 'xiangqi'; board: XqBoard; aiColor: XqColor; level: XqLevel }
  | { game: 'shogi'; position: ShogiPosition; level: ShogiLevel }

export type AIWorkerRequest = AIWorkerPayload & { id: number }

export type AIWorkerResult = AIMove | number | string | XqMove | ShogiMove | null

export interface AIWorkerResponse {
  id: number
  result: AIWorkerResult
}

globalThis.addEventListener('message', (event: MessageEvent<AIWorkerRequest>) => {
  const req = event.data
  let result: AIWorkerResult = null

  if (req.game === 'go') {
    result = chooseAIMove(req.state, req.level)
  } else if (req.game === 'caro') {
    result = chooseCaroMove(req.board, req.aiColor, req.level)
  } else if (req.game === 'chess') {
    result = chooseChessMove(new Chess(req.fen), req.level)
  } else if (req.game === 'xiangqi') {
    result = chooseXiangqiMove(req.board, req.aiColor, req.level)
  } else if (req.game === 'shogi') {
    result = chooseShogiMove(req.position, req.level)
  }

  const response: AIWorkerResponse = { id: req.id, result }
  globalThis.postMessage(response)
})
